// Device Control API Route
// POST /api/devices/[id]/control - Send control commands to smart devices

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { 
  DeviceValidator, 
  DeviceHelper,
  DeviceSimulator 
} from '@/lib/device-utils';
import {
  DeviceControlRequest,
  DeviceControlResponse,
  SmartDevice,
  DeviceState,
  DeviceActionType
} from '@/types/device';
import { v4 as uuidv4 } from 'uuid';
import { QuestProgressTracker } from '@/lib/quest-utils';

// POST /api/devices/[id]/control - Control device
export const POST = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const deviceId = params.id as string;
    
    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      );
    }
    
    const body = await request.json();
    const controlRequest = body as DeviceControlRequest;
    
    // Validate control request
    const validation = DeviceValidator.validateControlRequest(controlRequest);
    if (!validation.valid) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: validation.errors 
        },
        { status: 400 }
      );
    }
    
    // Find device
    const device = await prisma.smartDevice.findUnique({
      where: { id: deviceId }
    });
    
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Check ownership
    const formattedDevice = DeviceHelper.formatDeviceForResponse(device);
    if (!DeviceHelper.isValidDeviceOwner(formattedDevice, user.id)) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Check if device is online
    if (!device.isOnline) {
      return NextResponse.json(
        { error: 'Device is offline and cannot be controlled' },
        { status: 409 }
      );
    }
    
    // Validate that the action is compatible with device type
    const isCompatible = validateActionCompatibility(
      controlRequest.action, 
      formattedDevice.type
    );
    
    if (!isCompatible) {
      return NextResponse.json(
        { 
          error: `Action '${controlRequest.action}' is not supported for device type '${formattedDevice.type}'` 
        },
        { status: 400 }
      );
    }
    
    // Get current device state (simulate real-time state)
    const currentState = DeviceSimulator.simulateRealtimeState(formattedDevice);
    
    // Simulate device control action
    const controlResult = DeviceSimulator.simulateDeviceControl(
      currentState,
      controlRequest.action,
      controlRequest.parameters
    );
    
    const { newState, energyImpact, costImpact } = controlResult;
    
    // Generate action ID
    const actionId = uuidv4();
    
    // Log device action
    await prisma.deviceAction.create({
      data: {
        id: actionId,
        userId: user.id,
        deviceId: deviceId,
        actionType: controlRequest.action,
        actionData: {
          parameters: controlRequest.parameters,
          previousState: currentState,
          newState: newState
        },
        energyImpact,
        costImpact,
        triggeredBy: controlRequest.triggeredBy || 'user',
        questId: controlRequest.questId,
        executedAt: new Date()
      }
    });
    
    // Generate and save energy reading if there's significant impact
    if (Math.abs(energyImpact) > 0.1) { // Only log if impact > 0.1W
      const energyReading = DeviceSimulator.generateEnergyReading(
        formattedDevice, 
        newState
      );
      
      await prisma.energyReading.create({
        data: {
          ...energyReading,
          id: undefined // Let Prisma generate the ID
        }
      });
    }
    
    // Update quest progress for device actions
    const questProgress = await updateQuestProgressForDeviceAction(
      user.id,
      controlRequest.action,
      formattedDevice,
      energyImpact
    );
    
    // Update device's last update timestamp
    await prisma.smartDevice.update({
      where: { id: deviceId },
      data: { updatedAt: new Date() }
    });
    
    // Build response
    const response: DeviceControlResponse = {
      success: true,
      message: getSuccessMessage(controlRequest.action, controlRequest.parameters),
      deviceState: newState,
      actionId,
      energyImpact: Math.round(energyImpact * 100) / 100, // Round to 2 decimal places
      costImpact: Math.round(costImpact * 10000) / 10000, // Round to 4 decimal places
    };
    
    // Add quest progress if any
    if (questProgress.questUpdates.length > 0) {
      response.questProgress = questProgress.questUpdates[0]; // For now, return first quest update
    }
    
    return NextResponse.json({
      success: true,
      data: response
    });
    
  } catch (error) {
    console.error('Device control error:', error);
    return NextResponse.json(
      { error: 'Failed to control device' },
      { status: 500 }
    );
  }
});

// Helper function to validate action compatibility with device type
function validateActionCompatibility(action: DeviceActionType, deviceType: string): boolean {
  const compatibilityMatrix: Record<string, DeviceActionType[]> = {
    'THERMOSTAT': ['power_on', 'power_off', 'toggle_power', 'set_temperature', 'set_mode'],
    'LIGHT': ['power_on', 'power_off', 'toggle_power', 'set_brightness', 'set_color', 'set_mode'],
    'PLUG': ['power_on', 'power_off', 'toggle_power'],
    'SWITCH': ['power_on', 'power_off', 'toggle_power'],
    'FAN': ['power_on', 'power_off', 'toggle_power', 'set_fan_speed', 'set_mode'],
    'SECURITY_CAMERA': ['power_on', 'power_off', 'set_mode'],
    'DOOR_LOCK': ['power_on', 'power_off', 'lock', 'unlock'],
    'SENSOR': ['power_on', 'power_off'],
    'SPEAKER': ['power_on', 'power_off', 'toggle_power', 'set_volume', 'set_mode'],
    'TV': ['power_on', 'power_off', 'toggle_power', 'set_volume', 'set_mode'],
    'APPLIANCE': ['power_on', 'power_off', 'toggle_power', 'set_mode']
  };
  
  const supportedActions = compatibilityMatrix[deviceType] || [];
  return supportedActions.includes(action);
}

// Helper function to generate success messages
function getSuccessMessage(action: DeviceActionType, parameters: Record<string, any>): string {
  switch (action) {
    case 'power_on':
      return 'Device powered on successfully';
    case 'power_off':
      return 'Device powered off successfully';
    case 'toggle_power':
      return 'Device power toggled successfully';
    case 'set_brightness':
      return `Brightness set to ${parameters.brightness}%`;
    case 'set_temperature':
      return `Temperature set to ${parameters.temperature}°C`;
    case 'set_color':
      return 'Color changed successfully';
    case 'set_mode':
      return `Mode set to ${parameters.mode}`;
    case 'set_fan_speed':
      return `Fan speed set to ${parameters.fanSpeed}%`;
    case 'set_volume':
      return `Volume set to ${parameters.volume}%`;
    case 'lock':
      return 'Device locked successfully';
    case 'unlock':
      return 'Device unlocked successfully';
    case 'schedule_action':
      return 'Action scheduled successfully';
    default:
      return 'Device controlled successfully';
  }
}

// Helper function to update quest progress for device actions
async function updateQuestProgressForDeviceAction(
  userId: string,
  action: DeviceActionType,
  device: SmartDevice,
  energyImpact: number
): Promise<{ questUpdates: Array<{ questId: string; progressDelta: number; completed: boolean }> }> {
  try {
    // Get active quests that might be affected by this device action
    const activeQuests = await prisma.quest.findMany({
      where: {
        userId,
        status: 'active'
      },
      include: { objectives: true }
    });

    const questUpdates: Array<{ questId: string; progressDelta: number; completed: boolean }> = [];

    // Process each active quest
    for (const quest of activeQuests) {
      let questUpdated = false;
      
      // Check each objective
      for (const objective of quest.objectives) {
        if (objective.completed) continue;
        
        let progressDelta = 0;
        
        // Match objective types to device actions
        switch (objective.type) {
          case 'action':
            // Check if this action matches the objective parameters
            const actionTypes = objective.parameters?.actionTypes as string[];
            if (!actionTypes || actionTypes.includes(action)) {
              progressDelta = 1;
            }
            break;
            
          case 'device_usage':
            // Any device control action counts
            progressDelta = 1;
            break;
            
          case 'measurement':
            // Energy-related measurements
            if (Math.abs(energyImpact) > 0) {
              progressDelta = Math.abs(energyImpact) / 1000; // Convert W to kW
            }
            break;
            
          case 'cost_saving':
            // Cost savings from negative energy impact
            if (energyImpact < 0) {
              const costSavings = Math.abs(energyImpact) * 0.15 / 1000; // $0.15/kWh
              progressDelta = costSavings;
            }
            break;
            
          case 'efficiency':
            // Efficiency improvements (simplified)
            if (action.includes('set_') && device.energyEfficiency > 80) {
              progressDelta = device.energyEfficiency / 100;
            }
            break;
        }
        
        // Update quest progress if there's progress to be made
        if (progressDelta > 0) {
          try {
            const updateResult = await QuestProgressTracker.updateQuestProgress({
              questId: quest.id,
              objectiveId: objective.id,
              progressDelta,
              source: 'device_action',
              metadata: {
                deviceId: device.id,
                actionType: action,
                energyImpact,
                timestamp: new Date()
              }
            });
            
            if (!questUpdated) {
              questUpdates.push({
                questId: quest.id,
                progressDelta,
                completed: updateResult.questCompleted
              });
              questUpdated = true;
            }
            
          } catch (error) {
            console.error(`Failed to update quest ${quest.id} progress:`, error);
          }
        }
      }
    }

    return { questUpdates };
    
  } catch (error) {
    console.error('Failed to update quest progress for device action:', error);
    return { questUpdates: [] };
  }
}
