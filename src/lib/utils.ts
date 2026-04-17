// shadcn/ui 使用的 className 合并工具：clsx 组合条件类名，tailwind-merge 处理冲突的 Tailwind 类
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
