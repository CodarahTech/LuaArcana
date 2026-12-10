import { afterEach, expect, test, vi } from 'vitest';
import { createGyroAttacher } from './heroGyro';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('não registra deviceorientation se a permissão resolver após detach()', async () => {
  let resolvePermission!: (value: string) => void;
  const requestPermission = vi.fn(
    () =>
      new Promise<string>((resolve) => {
        resolvePermission = resolve;
      }),
  );

  vi.stubGlobal('DeviceOrientationEvent', { requestPermission });
  const addListener = vi.spyOn(window, 'addEventListener');
  const removeListener = vi.spyOn(window, 'removeEventListener');

  const gyro = createGyroAttacher(() => null);
  gyro.attach();
  gyro.attach();
  expect(requestPermission).toHaveBeenCalledTimes(1);

  gyro.detach();
  resolvePermission('granted');
  await Promise.resolve();
  await Promise.resolve();

  expect(addListener).not.toHaveBeenCalledWith('deviceorientation', expect.any(Function));
  expect(removeListener).not.toHaveBeenCalledWith('deviceorientation', expect.any(Function));
});

test('permite novo pedido após detach() em remontagem (StrictMode)', async () => {
  let resolveFirst!: (value: string) => void;
  let resolveSecond!: (value: string) => void;
  const requestPermission = vi
    .fn<() => Promise<string>>()
    .mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          resolveSecond = resolve;
        }),
    );

  vi.stubGlobal('DeviceOrientationEvent', { requestPermission });
  const addListener = vi.spyOn(window, 'addEventListener');

  const gyro = createGyroAttacher(() => null);
  gyro.attach();
  gyro.detach();
  gyro.attach();

  expect(requestPermission).toHaveBeenCalledTimes(2);
  resolveFirst('granted');
  await Promise.resolve();
  expect(addListener).not.toHaveBeenCalledWith('deviceorientation', expect.any(Function));

  resolveSecond('granted');
  await Promise.resolve();
  await Promise.resolve();
  expect(addListener).toHaveBeenCalledTimes(1);
  expect(addListener).toHaveBeenCalledWith('deviceorientation', expect.any(Function));

  gyro.detach();
});
