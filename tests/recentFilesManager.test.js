import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RecentFilesManager } from '../src/start/RecentFilesManager.js';

describe('RecentFilesManager', () => {
    let manager;

    beforeEach(() => {
        localStorage.clear();
        manager = new RecentFilesManager();
    });

    it('初期状態ではエントリが空配列であること', () => {
        expect(manager.getEntries()).toEqual([]);
    });

    it('addEntry で新しいエントリを追加できること', async () => {
        const id = await manager.addEntry({
            filename: 'test.zip',
            title: 'テスト文書',
            source: 'local'
        });

        expect(id).toBeDefined();
        const entries = manager.getEntries();
        expect(entries.length).toBe(1);
        expect(entries[0].filename).toBe('test.zip');
        expect(entries[0].title).toBe('テスト文書');
        expect(entries[0].source).toBe('local');
        expect(entries[0].lastOpened).toBeTypeOf('number');
    });

    it('同一ファイル名のエントリを追加した場合、重複せず先頭に更新されること', async () => {
        await manager.addEntry({ filename: 'doc1.zip', title: '文書1' });
        await manager.addEntry({ filename: 'doc2.zip', title: '文書2' });

        expect(manager.getEntries().length).toBe(2);
        expect(manager.getEntries()[0].filename).toBe('doc2.zip');

        // doc1 を再オープン
        await manager.addEntry({ filename: 'doc1.zip', title: '文書1（更新）' });

        const entries = manager.getEntries();
        expect(entries.length).toBe(2);
        expect(entries[0].filename).toBe('doc1.zip');
        expect(entries[0].title).toBe('文書1（更新）');
    });

    it('上限20件を超えた場合、古いエントリが自動削除されること', async () => {
        for (let i = 1; i <= 25; i++) {
            await manager.addEntry({ filename: `doc_${i}.zip`, title: `文書${i}` });
        }

        const entries = manager.getEntries();
        expect(entries.length).toBe(20);
        // 最新の doc_25 が先頭にあり、古い doc_1 〜 doc_5 は消えていること
        expect(entries[0].filename).toBe('doc_25.zip');
        expect(entries[entries.length - 1].filename).toBe('doc_6.zip');
    });

    it('removeEntry で特定のエントリを削除できること', async () => {
        const id1 = await manager.addEntry({ filename: 'file1.zip' });
        const id2 = await manager.addEntry({ filename: 'file2.zip' });

        expect(manager.getEntries().length).toBe(2);

        await manager.removeEntry(id1);

        const entries = manager.getEntries();
        expect(entries.length).toBe(1);
        expect(entries[0].id).toBe(id2);
    });

    it('clearAll で全エントリが消去されること', async () => {
        await manager.addEntry({ filename: 'file1.zip' });
        await manager.addEntry({ filename: 'file2.zip' });

        expect(manager.getEntries().length).toBe(2);

        await manager.clearAll();

        expect(manager.getEntries()).toEqual([]);
    });

    it('formatRelativeTime で正確な相対時刻を生成できること', () => {
        const now = Date.now();

        // 30秒前
        expect(manager.formatRelativeTime(now - 30 * 1000)).toBe('たった今');

        // 5分前
        expect(manager.formatRelativeTime(now - 5 * 60 * 1000)).toBe('5分前');

        // 3時間前
        expect(manager.formatRelativeTime(now - 3 * 3600 * 1000)).toBe('3時間前');

        // 1日前（昨日）
        expect(manager.formatRelativeTime(now - 25 * 3600 * 1000)).toBe('昨日');

        // 3日前
        expect(manager.formatRelativeTime(now - 3 * 86400 * 1000)).toBe('3日前');
    });

    it('renderList で空のときのメッセージが表示されること', () => {
        const div = document.createElement('div');
        manager.renderList(div, () => {});

        expect(div.innerHTML).toContain('最近開いたファイルはありません');
    });

    it('renderList でエントリ一覧と安全なエスケープが表示されること', async () => {
        await manager.addEntry({
            filename: '<script>alert(1)</script>.zip',
            title: '<b>太字</b>'
        });

        const div = document.createElement('div');
        manager.renderList(div, () => {});

        expect(div.innerHTML).toContain('&lt;script&gt;alert(1)&lt;/script&gt;.zip');
        expect(div.innerHTML).toContain('&lt;b&gt;太字&lt;/b&gt;');
    });
});

