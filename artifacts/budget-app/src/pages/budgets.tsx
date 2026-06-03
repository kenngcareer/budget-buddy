import { Layout } from "@/components/layout";
import {
  useGetBudgetStatus,
  useListCategories,
  useDeleteCategory,
  getListCategoriesQueryKey,
  getGetBudgetStatusQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Plus, Wallet, AlertCircle, Edit2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CategoryModal } from "@/components/category-modal";

interface CategoryItem {
  id: number;
  name: string;
  color: string;
  monthlyLimit: number | null;
}

export default function Budgets() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: budgetStatus, isLoading: isLoadingStatus } = useGetBudgetStatus({ month });
  const { data: allCategories, isLoading: isLoadingCats } = useListCategories();
  const deleteCategory = useDeleteCategory();

  const isLoading = isLoadingStatus || isLoadingCats;

  // Categories without a budget limit
  const unboundedCategories = allCategories?.filter(
    (c) => c.monthlyLimit == null
  ) ?? [];

  const handleDelete = () => {
    if (!deletingId) return;
    deleteCategory.mutate(
      { id: deletingId },
      {
        onSuccess: () => {
          toast({ title: "Category deleted" });
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
          setDeletingId(null);
        },
        onError: () => {
          toast({ title: "Failed to delete", variant: "destructive" });
          setDeletingId(null);
        },
      }
    );
  };

  const openAdd = () => {
    setEditingCat(null);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditingCat(cat);
    setModalOpen(true);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Budgets</h1>
            <p className="text-muted-foreground mt-1">Track your spending limits by category.</p>
          </div>
          <div className="flex items-center gap-3">
            <Input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-auto"
            />
            <Button onClick={openAdd} className="shrink-0 gap-2">
              <Plus className="h-4 w-4" />
              New Category
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-4">
                  <div className="flex justify-between">
                    <div className="h-6 w-24 bg-muted animate-pulse rounded" />
                    <div className="h-6 w-6 bg-muted animate-pulse rounded-full" />
                  </div>
                  <div className="h-2 w-full bg-muted animate-pulse rounded" />
                  <div className="h-4 w-32 bg-muted animate-pulse rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : budgetStatus && budgetStatus.length > 0 ? (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {budgetStatus.map((status) => (
                <Card
                  key={status.categoryId}
                  className={`overflow-hidden group ${
                    status.isOverBudget ? "border-red-200 dark:border-red-900/50" : ""
                  }`}
                >
                  <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-4 w-4 rounded-full shrink-0"
                        style={{ backgroundColor: status.color }}
                      />
                      <CardTitle className="text-base font-semibold">{status.categoryName}</CardTitle>
                    </div>
                    <div className="flex items-center gap-1">
                      {status.isOverBudget && (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground"
                          >
                            <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                              <path
                                d="M3.625 7.5C3.625 8.12132 3.12132 8.625 2.5 8.625C1.87868 8.625 1.375 8.12132 1.375 7.5C1.375 6.87868 1.87868 6.375 2.5 6.375C3.12132 6.375 3.625 6.87868 3.625 7.5ZM8.625 7.5C8.625 8.12132 8.12132 8.625 7.5 8.625C6.87868 8.625 6.375 8.12132 6.375 7.5C6.375 6.87868 6.87868 6.375 7.5 6.375C8.12132 6.375 8.625 6.87868 8.625 7.5ZM13.625 7.5C13.625 8.12132 13.1213 8.625 12.5 8.625C11.8787 8.625 11.375 8.12132 11.375 7.5C11.375 6.87868 11.8787 6.375 12.5 6.375C13.1213 6.375 13.625 6.87868 13.625 7.5Z"
                                fill="currentColor"
                                fillRule="evenodd"
                                clipRule="evenodd"
                              />
                            </svg>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() =>
                              openEdit({
                                id: status.categoryId,
                                name: status.categoryName,
                                color: status.color,
                                monthlyLimit: status.monthlyLimit,
                              })
                            }
                          >
                            <Edit2 className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-destructive focus:text-destructive"
                            onClick={() => setDeletingId(status.categoryId)}
                          >
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-end justify-between text-sm">
                        <div className="font-bold text-xl tracking-tight">
                          {formatCurrency(status.spent)}
                        </div>
                        <div className="text-muted-foreground text-xs mb-0.5">
                          of {formatCurrency(status.monthlyLimit)}
                        </div>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(status.percentUsed, 100)}%`,
                            backgroundColor: status.isOverBudget ? "#EF4444" : status.color,
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-sm border-t pt-3">
                      <span className="text-muted-foreground">
                        {status.isOverBudget ? "Over budget" : "Remaining"}
                      </span>
                      <span
                        className={`font-medium ${
                          status.isOverBudget ? "text-red-500" : ""
                        }`}
                      >
                        {status.isOverBudget ? "+" : ""}
                        {formatCurrency(Math.abs(status.remaining))}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Categories without limits */}
            {unboundedCategories.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-muted-foreground mb-3">
                  Categories without a budget limit
                </h2>
                <div className="flex flex-wrap gap-2">
                  {unboundedCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => openEdit({ id: cat.id, name: cat.name, color: cat.color, monthlyLimit: null })}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium hover:bg-muted transition-colors"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      {cat.name}
                      <span className="text-muted-foreground text-xs">Set limit</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 px-4 text-center bg-card rounded-xl border border-dashed">
            <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Wallet className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">No budgets set up yet</h3>
            <p className="text-muted-foreground mt-2 max-w-md">
              Create categories and set monthly limits to start tracking your spending progress.
            </p>
            <Button onClick={openAdd} className="mt-6 gap-2">
              <Plus className="h-4 w-4" />
              Create First Category
            </Button>
          </div>
        )}
      </div>

      <CategoryModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        category={editingCat}
      />

      <AlertDialog open={deletingId !== null} onOpenChange={(o) => !o && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the category. Existing transactions will become uncategorized.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
