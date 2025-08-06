import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function isPasswordStrong(password: string): { strong: boolean; message: string } {
    if (password.length < 8) {
        return { strong: false, message: "Password must be at least 8 characters long." };
    }
    if (!/[a-z]/.test(password)) {
        return { strong: false, message: "Password must contain at least one lowercase letter." };
    }
    if (!/[A-Z]/.test(password)) {
        return { strong: false, message: "Password must contain at least one uppercase letter." };
    }
    if (!/[0-9]/.test(password)) {
        return { strong: false, message: "Password must contain at least one number." };
    }
    if (!/[^a-zA-Z0-9]/.test(password)) {
        return { strong: false, message: "Password must contain at least one special character." };
    }
    return { strong: true, message: "Password is strong." };
}
