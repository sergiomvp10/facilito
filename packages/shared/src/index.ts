export * from './address';
export * from './constants';
export * from './enums';
export * from './fare';
export * from './schemas';
export type { Database, Json, Tables, TablesInsert, TablesUpdate, Enums } from './database.types';

import type { Tables } from './database.types';

export type City = Tables<'cities'>;
export type Profile = Tables<'profiles'>;
export type DriverProfile = Tables<'driver_profiles'>;
export type Ride = Tables<'rides'>;
export type WalletTransaction = Tables<'wallet_transactions'>;
