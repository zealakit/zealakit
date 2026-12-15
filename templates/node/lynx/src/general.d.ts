export {};

declare global {
  type Nullable<T> = T | null;

  type ApiGeneralResponse<T> = {
    data: T;
    message: string | null;
  };
}
