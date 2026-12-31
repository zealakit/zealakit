/*
 * Template linker script (`memory.x`).
 * Replace FLASH and RAM ORIGIN/LENGTH with values from your exact MCU datasheet!
 *
 * Common examples (verify against your chip reference manual before flashing):
 * - STM32F401RE: FLASH ORIGIN = 0x08000000, LENGTH = 512K | RAM ORIGIN = 0x20000000, LENGTH = 96K
 * - RP2040:      FLASH ORIGIN = 0x10000000, LENGTH = 2048K | RAM ORIGIN = 0x20000000, LENGTH = 256K
 * - RP2350:      FLASH ORIGIN = 0x10000000, LENGTH = 4096K | RAM ORIGIN = 0x20000000, LENGTH = 512K
 * - nRF52840:    FLASH ORIGIN = 0x00000000, LENGTH = 1024K | RAM ORIGIN = 0x20000000, LENGTH = 256K
 * - RISC-V:      Varies per SoC (e.g. GD32VF103, CH32V, ESP32-C3/C6 via SoC linker scripts)
 */

MEMORY
{
  FLASH : ORIGIN = 0x08000000, LENGTH = 256K
  RAM   : ORIGIN = 0x20000000, LENGTH = 64K
}
