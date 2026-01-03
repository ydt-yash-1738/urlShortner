const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function encodeBase62(num: number): string {
  let result = "";

  while (num > 0) {
    result = BASE62[num % 62] + result;
    num = Math.floor(num / 62);
  }

  return result.padStart(7, "0");
}
