'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  DollarSign,
  Leaf,
  Clock,
  X
} from 'lucide-react';
import { useEnergyMonitoring } from '@/hooks/useWebSocket';
import { format } from 'date-fns';

interface EnergyMonitorProps {
  deviceIds?: string[];
  roomIds?: string[];
  showAlerts?: boolean;
  chartHeight?: number;
}

export function EnergyMonitor({ 
  deviceIds = [], 
  roomIds = [], 
  showAlerts = true,
  chartHeight = 300 
}: EnergyMonitorProps) {
  const { 
    energyReadings, 
    energyStats, 
    energyAlerts, 
    clearAlert, 
    clearAllAlerts, 
    latestReading 
  } = useEnergyMonitoring({ deviceIds, roomIds });

  const [timeRange, setTimeRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');

  // Process readings for chart display
  const chartData = useMemo(() => {
    if (!energyReadings.length) return [];

    const now = new Date();
    const rangeMs = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000
    }[timeRange];

    return energyReadings
      .filter(reading => {
        const readingTime = new Date(reading.timestamp);
        return now.getTime() - readingTime.getTime() <= rangeMs;
      })
      .map(reading => ({
        timestamp: reading.timestamp,
        time: format(new Date(reading.timestamp), timeRange === '7d' ? 'MM/dd' : 'HH:mm'),
        power: reading.power,
        energy: reading.energy,
        cost: reading.cost
      }))
      .reverse(); // Show oldest to newest
  }, [energyReadings, timeRange]);

  // Calculate trends
  const powerTrend = useMemo(() => {
    if (chartData.length < 2) return null;
    
    const recent = chartData.slice(-10).reduce((sum, reading) => sum + reading.power, 0) / Math.min(10, chartData.length);
    const earlier = chartData.slice(-20, -10).reduce((sum, reading) => sum + reading.power, 0) / Math.min(10, chartData.length - 10);
    
    if (!earlier) return null;
    
    const change = ((recent - earlier) / earlier) * 100;
    return { change, increasing: change > 0 };
  }, [chartData]);

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

  const formatPower = (value: number) => 
    value >= 1000 ? `${(value / 1000).toFixed(1)} kW` : `${value.toFixed(0)} W`;

  return (
    <div className="space-y-6">
      {/* Current Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Current Power</p>
                <div className="flex items-center space-x-2">
                  <p className="text-2xl font-bold">
                    {latestReading ? formatPower(latestReading.power) : '--'}
                  </p>
                  {powerTrend && (
                    <div className={`flex items-center ${
                      powerTrend.increasing ? 'text-red-500' : 'text-green-500'
                    }`}>
                      {powerTrend.increasing ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm ml-1">
                        {Math.abs(powerTrend.change).toFixed(1)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <Zap className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Energy</p>
                <p className="text-2xl font-bold">
                  {energyStats?.totalConsumption 
                    ? `${energyStats.totalConsumption.toFixed(2)} kWh`
                    : '--'
                  }
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">
                  {energyStats?.totalCost 
                    ? formatCurrency(energyStats.totalCost)
                    : '--'
                  }
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">CO₂ Saved</p>
                <p className="text-2xl font-bold">
                  {energyStats?.savings?.co2 
                    ? `${energyStats.savings.co2.toFixed(1)} kg`
                    : '--'
                  }
                </p>
              </div>
              <Leaf className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Energy Alerts */}
      {showAlerts && energyAlerts.length > 0 && (
        <Card className="border-orange-200 bg-orange-50/50 dark:border-orange-800 dark:bg-orange-950/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                <CardTitle className="text-lg">Energy Alerts</CardTitle>
                <Badge variant="secondary">{energyAlerts.length}</Badge>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllAlerts}
                className="text-orange-600 hover:text-orange-700"
              >
                Clear All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {energyAlerts.slice(0, 5).map((alert, index) => (
              <div 
                key={index}
                className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border"
              >
                <div className="flex items-center space-x-3">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  <div>
                    <p className="text-sm font-medium">{alert.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(alert.timestamp), 'HH:mm:ss')}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => clearAlert(index)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Power Consumption Chart */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Power Consumption</CardTitle>
            <div className="flex items-center space-x-2">
              {(['1h', '6h', '24h', '7d'] as const).map((range) => (
                <Button
                  key={range}
                  variant={timeRange === range ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setTimeRange(range)}
                >
                  {range}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={chartHeight}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="time"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatPower}
                />
                <Tooltip 
                  labelFormatter={(label) => `Time: ${label}`}
                  formatter={(value: number, name: string) => [
                    name === 'power' ? formatPower(value) : value,
                    name === 'power' ? 'Power' : 'Energy'
                  ]}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="power" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, stroke: 'hsl(var(--primary))', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              <div className="text-center">
                <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Waiting for energy data...</p>
                <p className="text-sm mt-2">Real-time readings will appear here</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Energy vs Cost Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Energy Usage & Cost</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="time"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  yAxisId="energy"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${value} kWh`}
                />
                <YAxis 
                  yAxisId="cost"
                  orientation="right"
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatCurrency}
                />
                <Tooltip 
                  labelFormatter={(label) => `Time: ${label}`}
                  formatter={(value: number, name: string) => [
                    name === 'energy' ? `${value.toFixed(3)} kWh` : formatCurrency(value),
                    name === 'energy' ? 'Energy' : 'Cost'
                  ]}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Area 
                  yAxisId="energy"
                  type="monotone" 
                  dataKey="energy" 
                  stackId="1"
                  stroke="hsl(var(--primary))" 
                  fill="hsl(var(--primary))"
                  fillOpacity={0.3}
                />
                <Area 
                  yAxisId="cost"
                  type="monotone" 
                  dataKey="cost" 
                  stackId="2"
                  stroke="#f59e0b" 
                  fill="#f59e0b"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Additional Stats */}
      {energyStats && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Energy Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Average Power</p>
                <p className="text-lg font-semibold text-blue-700 dark:text-blue-300">
                  {formatPower(energyStats.averagePower || 0)}
                </p>
              </div>
              <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Peak Power</p>
                <p className="text-lg font-semibold text-red-700 dark:text-red-300">
                  {formatPower(energyStats.peakPower || 0)}
                </p>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Efficiency</p>
                <p className="text-lg font-semibold text-green-700 dark:text-green-300">
                  {energyStats.efficiency?.toFixed(1) || 0}%
                </p>
              </div>
              <div className="p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
                <p className="text-sm text-muted-foreground">Money Saved</p>
                <p className="text-lg font-semibold text-orange-700 dark:text-orange-300">
                  {energyStats.savings?.cost ? formatCurrency(energyStats.savings.cost) : '--'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default EnergyMonitor;