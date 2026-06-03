import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetMonthlySummary, useGetRecentTransactions, useGetBudgetStatus } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/format";
import { ArrowDownIcon, ArrowUpIcon, Wallet, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { TransactionModal } from "@/components/transaction-modal";

export default function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false);
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  
  const { data: summary, isLoading: isLoadingSummary } = useGetMonthlySummary({ month: currentMonth });
  const { data: recentTransactions, isLoading: isLoadingRecent } = useGetRecentTransactions({ limit: 5 });
  const { data: budgetStatus, isLoading: isLoadingBudgets } = useGetBudgetStatus({ month: currentMonth });

  return (
    <>
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of your finances for {new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date())}.</p>
          </div>
          <Button onClick={() => setModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
              <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <ArrowDownIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <div className="h-8 w-24 bg-muted animate-pulse rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalIncome || 0)}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
              <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <ArrowUpIcon className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <div className="h-8 w-24 bg-muted animate-pulse rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalExpenses || 0)}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Net Savings</CardTitle>
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Wallet className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingSummary ? (
                <div className="h-8 w-24 bg-muted animate-pulse rounded"></div>
              ) : (
                <div className="text-2xl font-bold">{formatCurrency(summary?.netSavings || 0)}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Budget Status */}
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Budget Progress</CardTitle>
              <CardDescription>How you're tracking against limits this month.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {isLoadingBudgets ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-20 bg-muted animate-pulse rounded"></div>
                        <div className="h-4 w-16 bg-muted animate-pulse rounded"></div>
                      </div>
                      <div className="h-2 w-full bg-muted animate-pulse rounded"></div>
                    </div>
                  ))
                ) : budgetStatus && budgetStatus.length > 0 ? (
                  budgetStatus.slice(0, 4).map((status) => (
                    <div key={status.categoryId} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: status.color }} />
                          <span className="font-medium">{status.categoryName}</span>
                        </div>
                        <span className="text-muted-foreground">
                          {formatCurrency(status.spent)} / {formatCurrency(status.monthlyLimit)}
                        </span>
                      </div>
                      <Progress value={status.percentUsed} className="h-2" indicatorClassName={status.isOverBudget ? "bg-red-500" : undefined} style={{ '--progress-background': status.color } as any} />
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    No budgets set up yet.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card className="col-span-1">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Transactions</CardTitle>
                <CardDescription>Your latest financial activity.</CardDescription>
              </div>
              <Link href="/transactions" className="text-sm text-primary hover:underline font-medium">
                View All
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {isLoadingRecent ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-muted animate-pulse rounded-full"></div>
                        <div className="space-y-1">
                          <div className="h-4 w-24 bg-muted animate-pulse rounded"></div>
                          <div className="h-3 w-16 bg-muted animate-pulse rounded"></div>
                        </div>
                      </div>
                      <div className="h-4 w-16 bg-muted animate-pulse rounded"></div>
                    </div>
                  ))
                ) : recentTransactions && recentTransactions.length > 0 ? (
                  recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="h-10 w-10 rounded-full flex items-center justify-center bg-muted/50"
                          style={transaction.categoryColor ? { backgroundColor: `${transaction.categoryColor}20`, color: transaction.categoryColor } : {}}
                        >
                          {transaction.type === 'expense' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium leading-none">{transaction.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatDate(transaction.date)} {transaction.categoryName ? `• ${transaction.categoryName}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className={`text-sm font-medium ${transaction.type === 'expense' ? '' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {transaction.type === 'expense' ? '-' : '+'}{formatCurrency(transaction.amount)}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    No recent transactions.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
    <TransactionModal open={modalOpen} onOpenChange={setModalOpen} transaction={null} />
    </>
  );
}
