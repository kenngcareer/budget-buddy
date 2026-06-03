import { Layout } from "@/components/layout";
import { useGetSpendingTrend, useGetCategoryBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatMonth } from "@/lib/format";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { PieChart as PieChartIcon } from "lucide-react";

export default function Analytics() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const { data: trendData, isLoading: isLoadingTrend } = useGetSpendingTrend({ months: 6 });
  const { data: breakdownData, isLoading: isLoadingBreakdown } = useGetCategoryBreakdown({ month });

  // Format trend data for chart
  const formattedTrendData = trendData?.map(point => ({
    ...point,
    displayMonth: formatMonth(point.month).split(' ')[0], // Just the month name
  }));

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
          <p className="text-muted-foreground mt-1">Deep dive into your financial habits.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Trend Chart */}
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>Income vs Expenses (6 Months)</CardTitle>
              <CardDescription>Track your cash flow over time.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTrend ? (
                <div className="h-[350px] w-full bg-muted/20 animate-pulse rounded-lg flex items-center justify-center">
                  <span className="text-muted-foreground">Loading chart...</span>
                </div>
              ) : trendData && trendData.length > 0 ? (
                <div className="h-[350px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={formattedTrendData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                      <XAxis 
                        dataKey="displayMonth" 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <Tooltip 
                        cursor={{ fill: 'hsl(var(--muted)/0.4)' }}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: 'var(--shadow-md)' }}
                        formatter={(value: number) => [formatCurrency(value), undefined]}
                      />
                      <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                      <Bar dataKey="income" name="Income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      <Bar dataKey="expenses" name="Expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                  Not enough data for trend analysis.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Breakdown Chart */}
          <Card className="col-span-2 md:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle>Spending by Category</CardTitle>
                <CardDescription>Where your money went</CardDescription>
              </div>
              <Input 
                type="month" 
                value={month} 
                onChange={(e) => setMonth(e.target.value)} 
                className="w-auto h-8 text-xs" 
              />
            </CardHeader>
            <CardContent>
              {isLoadingBreakdown ? (
                <div className="h-[300px] w-full bg-muted/20 animate-pulse rounded-lg"></div>
              ) : breakdownData && breakdownData.length > 0 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={breakdownData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="amount"
                      >
                        {breakdownData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number, name: string, props: any) => [
                          formatCurrency(value), 
                          props.payload.categoryName
                        ]}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex flex-col items-center justify-center text-muted-foreground">
                  <PieChartIcon className="h-10 w-10 mb-2 opacity-20" />
                  <p>No expenses for this month.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Breakdown List */}
          <Card className="col-span-2 md:col-span-1">
            <CardHeader>
              <CardTitle>Category Details</CardTitle>
              <CardDescription>Detailed breakdown for the month</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingBreakdown ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="flex justify-between items-center">
                      <div className="h-4 w-24 bg-muted animate-pulse rounded"></div>
                      <div className="h-4 w-16 bg-muted animate-pulse rounded"></div>
                    </div>
                  ))}
                </div>
              ) : breakdownData && breakdownData.length > 0 ? (
                <div className="space-y-5">
                  {breakdownData.map((item) => (
                    <div key={item.categoryId || 'uncategorized'} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="font-medium">{item.categoryName}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground text-xs">{item.percentage.toFixed(1)}%</span>
                          <span className="font-medium">{formatCurrency(item.amount)}</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full" 
                          style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                  No data to display.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
