import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCreateCategory,
  useUpdateCategory,
  getListCategoriesQueryKey,
  getGetBudgetStatusQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const PRESET_COLORS = [
  "#6366F1", "#10B981", "#F59E0B", "#3B82F6", "#8B5CF6",
  "#EC4899", "#14B8A6", "#F97316", "#EF4444", "#6B7280",
];

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().min(1, "Color is required"),
  monthlyLimit: z.coerce.number().positive("Must be positive").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Category {
  id: number;
  name: string;
  color: string;
  monthlyLimit: number | null;
}

interface CategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
}

export function CategoryModal({ open, onOpenChange, category }: CategoryModalProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", color: "#10B981", monthlyLimit: "" },
  });

  useEffect(() => {
    if (category) {
      reset({
        name: category.name,
        color: category.color,
        monthlyLimit: category.monthlyLimit ?? "",
      });
    } else {
      reset({ name: "", color: "#10B981", monthlyLimit: "" });
    }
  }, [category, open, reset]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetBudgetStatusQueryKey() });
  };

  const onSubmit = (values: FormValues) => {
    const payload = {
      name: values.name,
      color: values.color,
      monthlyLimit: values.monthlyLimit ? Number(values.monthlyLimit) : null,
    };

    if (category) {
      updateCategory.mutate(
        { id: category.id, data: payload },
        {
          onSuccess: () => {
            toast({ title: "Category updated" });
            invalidateAll();
            onOpenChange(false);
          },
          onError: () => toast({ title: "Failed to update", variant: "destructive" }),
        }
      );
    } else {
      createCategory.mutate(
        { data: payload },
        {
          onSuccess: () => {
            toast({ title: "Category created" });
            invalidateAll();
            onOpenChange(false);
          },
          onError: () => toast({ title: "Failed to create", variant: "destructive" }),
        }
      );
    }
  };

  const selectedColor = watch("color");
  const isPending = createCategory.isPending || updateCategory.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? "Edit Category" : "New Category"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cat-name">Category Name</Label>
            <Input id="cat-name" placeholder="e.g. Groceries" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex items-center gap-3 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue("color", c)}
                  className={`h-7 w-7 rounded-full transition-all ${
                    selectedColor === c ? "ring-2 ring-offset-2 ring-foreground/30 scale-110" : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <Input
                type="color"
                value={selectedColor}
                onChange={(e) => setValue("color", e.target.value)}
                className="h-7 w-12 p-0.5 rounded-md cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="limit">Monthly Budget Limit ($)</Label>
            <Input
              id="limit"
              type="number"
              step="1"
              min="1"
              placeholder="e.g. 500 (optional)"
              {...register("monthlyLimit")}
            />
            <p className="text-xs text-muted-foreground">Leave blank for no limit</p>
            {errors.monthlyLimit && <p className="text-xs text-destructive">{String(errors.monthlyLimit.message)}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending} style={{ backgroundColor: selectedColor }}>
              {isPending ? "Saving..." : category ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
