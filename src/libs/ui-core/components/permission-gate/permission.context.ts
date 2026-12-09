import { createContext } from 'react';

/** Says whether the person may do something the app names (`'orders.edit'`). */
export type Can = (permission: string) => boolean;

export const PermissionContext = createContext<Can | null>(null);
