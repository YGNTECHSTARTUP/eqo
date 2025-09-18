'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { 
  Lightbulb, 
  Thermometer, 
  Plug, 
  Wifi, 
  WifiOff, 
  Loader2,
  CheckCircle,
  AlertCircle,
  Battery,
  Signal
} from 'lucide-react';
import { useDeviceUpdates, useDeviceActions } from '@/hooks/useWebSocket';
import { useControlDevice } from '@/lib/api';
import { toast } from 'sonner';

interface DeviceStatusCardProps {
  device: {
    id: string;
    name: string;
    type: 'LIGHT' | 'THERMOSTAT' | 'PLUG' | 'SENSOR' | 'SWITCH';
    room: string;
    isOnline: boolean;
    status: any;
    capabilities: Array<{
      type: string;
      supported: boolean;
      min?: number;
      max?: number;
    }>;
  };
  showControls?: boolean;
}

const DeviceIcons = {
  LIGHT: Lightbulb,
  THERMOSTAT: Thermometer,
  PLUG: Plug,
  SENSOR: Thermometer,
  SWITCH: Plug
};

export function DeviceStatusCard({ device, showControls = true }: DeviceStatusCardProps) {
  const { deviceStates, getDeviceState } = useDeviceUpdates([device.id]);
  const { actionStates, getActionState, clearActionState } = useDeviceActions();
  const controlDeviceMutation = useControlDevice();
  
  // Get real-time device state or fallback to initial state
  const realTimeState = getDeviceState(device.id) || device.status;
  const isOnline = realTimeState?.isOnline ?? device.isOnline;
  
  const [pendingActions, setPendingActions] = useState<Set<string>>(new Set());

  const Icon = DeviceIcons[device.type];

  // Handle device control with action tracking
  const handleControl = async (action: string, parameters: any = {}) => {
    const actionId = `${device.id}-${action}-${Date.now()}`;
    
    try {
      setPendingActions(prev => new Set([...prev, actionId]));
      
      const result = await controlDeviceMutation.mutate({
        deviceId: device.id,
        action,
        parameters: { ...parameters, actionId }
      });

      if (result) {
        // Monitor action completion
        const checkActionStatus = () => {
          const actionResult = getActionState(actionId);
          
          if (actionResult) {
            setPendingActions(prev => {
              const newSet = new Set(prev);
              newSet.delete(actionId);
              return newSet;
            });

            if (actionResult.status === 'completed') {
              toast.success(`${device.name} ${action} completed`);
            } else if (actionResult.status === 'failed') {
              toast.error(`${device.name} ${action} failed: ${actionResult.error}`);
            }
            
            clearActionState(actionId);
          } else {
            // Check again in a moment if action is still pending
            setTimeout(checkActionStatus, 1000);
          }
        };

        setTimeout(checkActionStatus, 100);
      }
    } catch (error) {
      console.error('Device control error:', error);
      setPendingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(actionId);
        return newSet;
      });
    }
  };

  const handlePowerToggle = () => {
    const action = realTimeState?.power ? 'POWER_OFF' : 'POWER_ON';
    handleControl(action);
  };

  const handleBrightnessChange = (value: number[]) => {
    handleControl('SET_BRIGHTNESS', { brightness: value[0] });
  };

  const handleTemperatureChange = (value: number[]) => {
    handleControl('SET_TEMPERATURE', { temperature: value[0] });
  };

  const isActionPending = pendingActions.size > 0;
  const lastUpdate = realTimeState?.lastUpdate ? new Date(realTimeState.lastUpdate) : null;

  // Get capability info
  const hasPowerControl = device.capabilities.some(c => c.type === 'POWER' && c.supported);
  const hasBrightnessControl = device.capabilities.some(c => c.type === 'BRIGHTNESS' && c.supported);
  const hasTemperatureControl = device.capabilities.some(c => c.type === 'TEMPERATURE' && c.supported);

  const brightnessCapability = device.capabilities.find(c => c.type === 'BRIGHTNESS');
  const temperatureCapability = device.capabilities.find(c => c.type === 'TEMPERATURE');

  return (
    <Card className={`transition-all duration-200 ${
      isOnline 
        ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20' 
        : 'border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20'
    }`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${
              isOnline 
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' 
                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
            }`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-lg">{device.name}</CardTitle>
              <p className="text-sm text-muted-foreground">{device.room}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {isOnline ? (
              <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/30">
                <Wifi className="w-3 h-3 mr-1" />
                Online
              </Badge>
            ) : (
              <Badge variant="destructive" className="bg-red-100 text-red-800 dark:bg-red-900/30">
                <WifiOff className="w-3 h-3 mr-1" />
                Offline
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Device Status Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Status:</span>
            <div className="flex items-center space-x-1">
              {realTimeState?.power ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-gray-400" />
              )}
              <span className={realTimeState?.power ? 'text-green-700 dark:text-green-300' : 'text-gray-500'}>
                {realTimeState?.power ? 'On' : 'Off'}
              </span>
            </div>
          </div>

          {realTimeState?.batteryLevel && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Battery:</span>
              <div className="flex items-center space-x-1">
                <Battery className="w-4 h-4" />
                <span>{realTimeState.batteryLevel}%</span>
              </div>
            </div>
          )}

          {realTimeState?.signalStrength && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Signal:</span>
              <div className="flex items-center space-x-1">
                <Signal className="w-4 h-4" />
                <span>{realTimeState.signalStrength}%</span>
              </div>
            </div>
          )}

          {lastUpdate && (
            <div className="col-span-2 flex items-center justify-between">
              <span className="text-muted-foreground">Last Update:</span>
              <span className="text-xs">
                {lastUpdate.toLocaleTimeString()}
              </span>
            </div>
          )}
        </div>

        {/* Device Controls */}
        {showControls && isOnline && (
          <div className="space-y-4 pt-2 border-t">
            <h4 className="text-sm font-medium">Controls</h4>
            
            {/* Power Control */}
            {hasPowerControl && (
              <div className="flex items-center justify-between">
                <span className="text-sm">Power</span>
                <div className="flex items-center space-x-2">
                  {isActionPending && <Loader2 className="w-4 h-4 animate-spin" />}
                  <Switch
                    checked={realTimeState?.power || false}
                    onCheckedChange={handlePowerToggle}
                    disabled={isActionPending || controlDeviceMutation.loading}
                  />
                </div>
              </div>
            )}

            {/* Brightness Control */}
            {hasBrightnessControl && realTimeState?.power && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Brightness</span>
                  <span className="text-sm text-muted-foreground">
                    {realTimeState?.brightness || 0}%
                  </span>
                </div>
                <Slider
                  value={[realTimeState?.brightness || 0]}
                  onValueChange={handleBrightnessChange}
                  min={brightnessCapability?.min || 0}
                  max={brightnessCapability?.max || 100}
                  step={1}
                  disabled={isActionPending || controlDeviceMutation.loading}
                  className="w-full"
                />
              </div>
            )}

            {/* Temperature Control */}
            {hasTemperatureControl && realTimeState?.power && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Temperature</span>
                  <span className="text-sm text-muted-foreground">
                    {realTimeState?.targetTemperature || realTimeState?.temperature || 0}°C
                  </span>
                </div>
                <Slider
                  value={[realTimeState?.targetTemperature || realTimeState?.temperature || 20]}
                  onValueChange={handleTemperatureChange}
                  min={temperatureCapability?.min || 10}
                  max={temperatureCapability?.max || 35}
                  step={0.5}
                  disabled={isActionPending || controlDeviceMutation.loading}
                  className="w-full"
                />
              </div>
            )}

            {/* Color Control (for lights) */}
            {device.type === 'LIGHT' && realTimeState?.power && realTimeState?.color && (
              <div className="space-y-2">
                <span className="text-sm">Color</span>
                <div className="flex items-center space-x-2">
                  <div 
                    className="w-8 h-8 rounded border-2 border-border"
                    style={{
                      backgroundColor: `hsl(${realTimeState.color.hue}, ${realTimeState.color.saturation}%, ${realTimeState.color.lightness}%)`
                    }}
                  />
                  <div className="text-xs text-muted-foreground">
                    HSL({realTimeState.color.hue}, {realTimeState.color.saturation}%, {realTimeState.color.lightness}%)
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Offline Message */}
        {!isOnline && (
          <div className="text-center py-4 text-muted-foreground">
            <WifiOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Device is offline</p>
            {realTimeState?.disconnectReason && (
              <p className="text-xs mt-1">Reason: {realTimeState.disconnectReason}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Grid component for multiple devices
interface DeviceGridProps {
  devices: any[];
  showControls?: boolean;
  columns?: number;
}

export function DeviceGrid({ devices, showControls = true, columns = 3 }: DeviceGridProps) {
  return (
    <div className={`grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns}`}>
      {devices.map((device) => (
        <DeviceStatusCard
          key={device.id}
          device={device}
          showControls={showControls}
        />
      ))}
    </div>
  );
}

export default DeviceStatusCard;