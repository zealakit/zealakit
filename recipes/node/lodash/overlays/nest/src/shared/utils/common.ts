import chunk from "lodash/chunk.js";
import debounce from "lodash/debounce.js";
import groupBy from "lodash/groupBy.js";
import omit from "lodash/omit.js";
import pick from "lodash/pick.js";
import throttle from "lodash/throttle.js";
import uniqBy from "lodash/uniqBy.js";

export type KeySelector<T> = keyof T | ((item: T) => string | number);
export type TimedFn<TArgs extends unknown[]> = {
  (...args: TArgs): void;
  cancel: () => void;
  flush: () => void;
};

/** Split `items` into fixed-size chunks. */
export function chunkItems<T>(items: readonly T[], size: number): T[][] {
  return chunk(items, size);
}

/** Group `items` by property key or selector. */
export function groupItemsBy<T extends object>(
  items: readonly T[],
  iteratee: KeySelector<T>,
): Record<string, T[]> {
  return groupBy(items, iteratee);
}

/** Return a shallow copy with only flat own `keys` preserved. */
export function pickFields<T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  return pick(obj, keys) as Pick<T, K>;
}

/** Return a shallow copy with flat own `keys` removed. */
export function omitFields<T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Omit<T, K> {
  return omit(obj, keys) as Omit<T, K>;
}

/** Deduplicate `items` by property key or selector. */
export function uniqueBy<T>(items: readonly T[], iteratee: KeySelector<T>): T[] {
  return uniqBy(items, iteratee);
}

/** Create a debounced function that delays invoking `fn` until after `waitMs` have elapsed. */
export function debounceFn<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  waitMs: number,
): TimedFn<TArgs> {
  return debounce(fn, waitMs);
}

/** Create a throttled function that invokes `fn` at most once per `waitMs` interval. */
export function throttleFn<TArgs extends unknown[]>(
  fn: (...args: TArgs) => void,
  waitMs: number,
): TimedFn<TArgs> {
  return throttle(fn, waitMs);
}
