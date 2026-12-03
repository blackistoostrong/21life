import { describe, expect, it, vi } from 'vitest';

const io = vi.hoisted(() => ({
  download: vi.fn(),
  arts: vi.fn(),
  release: vi.fn(),
  files: new Set<string>(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///documents/',
  getInfoAsync: vi.fn(async (uri: string) => ({
    exists: uri.endsWith('/') || uri.includes('.download-') || io.files.has(uri), size: 10_000,
  })),
  makeDirectoryAsync: vi.fn(async () => undefined), readDirectoryAsync: vi.fn(async () => []),
  readAsStringAsync: vi.fn(), writeAsStringAsync: vi.fn(async () => undefined),
  deleteAsync: vi.fn(async (uri: string) => { io.files.delete(uri); }),
  moveAsync: vi.fn(async ({ to }: { to: string }) => { io.files.add(to); }), downloadAsync: io.download,
}));
vi.mock('expo-image', () => ({ Image: {
  loadAsync: vi.fn(async () => ({ width: 800, height: 600, release: io.release })),
  prefetch: vi.fn(async () => true),
} }));
vi.mock('@/lib/commander-arts', () => ({ fetchCommanderArtOptions: io.arts }));

import { peekDeckImageUri, prefetchCommanderArtsByName, prefetchDeckImageUrls, resolveDeckImageUri } from '@/lib/deck-image-cache';

describe('artwork work budget', () => {
  it('resolves a missing commander with one download, retaining all art choices for the picker', async () => {
    const arts = Array.from({ length: 8 }, (_, index) => ({ imageUrl: `https://example.test/printing-${index}.jpg` }));
    io.arts.mockResolvedValue(arts);
    io.download.mockImplementation(async (_url: string, uri: string) => ({ status: 200, uri }));
    const choices = await prefetchCommanderArtsByName('Demand test commander', { background: true });
    expect(choices).toEqual(arts.map(art => art.imageUrl));
    expect(io.download).toHaveBeenCalledTimes(1);
    expect(io.release).toHaveBeenCalledTimes(1);
    expect(await resolveDeckImageUri(null, 'Demand test commander')).toMatch(/^file:/);
    expect(io.arts).toHaveBeenCalledTimes(1);
    expect(io.download).toHaveBeenCalledTimes(1);
  });

  it('bounds background downloads to two and deduplicates selected URLs', async () => {
    let active = 0;
    let peak = 0;
    const downloaded: string[] = [];
    io.download.mockImplementation(async (url: string, uri: string) => {
      active += 1; peak = Math.max(peak, active); downloaded.push(url);
      await new Promise(resolve => setTimeout(resolve, 5));
      active -= 1;
      return { status: 200, uri };
    });
    const urls = Array.from({ length: 20 }, (_, index) => `https://example.test/selected-${index}.jpg`);
    await prefetchDeckImageUrls([...urls, ...urls], { background: true });
    expect(downloaded).toHaveLength(20);
    expect(peak).toBeLessThanOrEqual(2);
    await prefetchDeckImageUrls(urls, { background: true });
    expect(downloaded).toHaveLength(20);
  });

  it('does not replace a selected printing with the cached default for that commander', async () => {
    io.arts.mockResolvedValue([{ imageUrl: 'https://example.test/default.jpg' }]);
    io.download.mockImplementation(async (_url: string, uri: string) => ({ status: 200, uri }));
    await prefetchCommanderArtsByName('Chosen printing commander');
    const selected = 'https://example.test/my-printing.jpg';
    expect(peekDeckImageUri(selected, 'Chosen printing commander')).toBeNull();
    expect(await resolveDeckImageUri(selected, 'Chosen printing commander')).toMatch(/^file:/);
    expect(io.download).toHaveBeenLastCalledWith(selected, expect.any(String), expect.any(Object));
  });
});
