'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// Supabaseクライアントの初期化
const supabaseUrl = 'https://ztmgmwdwnuxxbhrtyvpe.supabase.co';
const supabaseAnonKey = 'sb_publishable_H5b6Zr-paWWm_02GbdegJA_kT68KfuP';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

type EventLog = {
  id: string;
  date: string;
  title: string;
  group: string;
  member: string | null;
  venue: string | null;
  price: number;
  memo: string | null;
};

export default function IdolApp() {
  const [logs, setLogs] = useState<EventLog[]>([]);
  const [loading, setLoading] = useState(true);

  // 編集中のログID（nullの場合は新規作成モード）
  const [editingId, setEditingId] = useState<string | null>(null);

  // 入力フォームの状態
  const [form, setForm] = useState({
    date: '',
    title: '',
    group: '',
    member: '',
    venue: '',
    price: '',
    memo: '',
  });

  // 初回読み込み時にSupabaseからデータを取得
  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('logs')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      console.error('データ取得エラー:', error);
    } else if (data) {
      setLogs(data as EventLog[]);
    }
    setLoading(false);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 編集モードを開始する処理
  const handleStartEdit = (log: EventLog) => {
    setEditingId(log.id);
    setForm({
      date: log.date || '',
      title: log.title || '',
      group: log.group || '',
      member: log.member || '',
      venue: log.venue || '',
      price: log.price ? log.price.toString() : '',
      memo: log.memo || '',
    });
    // フォーム位置までスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 編集をキャンセルする処理
  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({
      date: '',
      title: '',
      group: '',
      member: '',
      venue: '',
      price: '',
      memo: '',
    });
  };

  // 新規保存 または 更新（編集）処理
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.group || !form.date) {
      alert('日付、イベント名、グループ名は必須です！');
      return;
    }

    const payload = {
      date: form.date,
      title: form.title,
      group: form.group,
      member: form.member || null,
      venue: form.venue || null,
      price: Number(form.price) || 0,
      memo: form.memo || null,
    };

    if (editingId) {
      // --- 更新（UPDATE）処理 ---
      const { data, error } = await supabase
        .from('logs')
        .update(payload)
        .eq('id', editingId)
        .select();

      if (error) {
        alert('更新に失敗しました: ' + error.message);
      } else if (data) {
        setLogs(
          logs.map((item) =>
            item.id === editingId ? (data[0] as EventLog) : item
          )
        );
        handleCancelEdit();
      }
    } else {
      // --- 新規追加（INSERT）処理 ---
      const { data, error } = await supabase
        .from('logs')
        .insert([payload])
        .select();

      if (error) {
        alert('保存に失敗しました: ' + error.message);
      } else if (data) {
        setLogs([data[0] as EventLog, ...logs]);
        handleCancelEdit();
      }
    }
  };

  // ログ削除処理
  const handleDelete = async (id: string) => {
    if (!confirm('この参戦ログを削除しますか？')) return;

    const { error } = await supabase.from('logs').delete().eq('id', id);
    if (error) {
      alert('削除に失敗しました: ' + error.message);
    } else {
      setLogs(logs.filter((log) => log.id !== id));
      if (editingId === id) handleCancelEdit();
    }
  };

  const totalPrice = logs.reduce((acc, cur) => acc + Number(cur.price || 0), 0);

  return (
    <div
      style={{
        maxWidth: '800px',
        margin: '0 auto',
        padding: '20px',
        fontFamily: 'sans-serif',
      }}
    >
      <header
        style={{
          borderBottom: '2px solid #ec4899',
          paddingBottom: '10px',
          marginBottom: '20px',
        }}
      >
        <h1 style={{ color: '#ec4899', margin: 0 }}>🎤 アイドル参戦管理 App</h1>
        <p style={{ color: '#666', fontSize: '14px', marginTop: '5px' }}>
          Database Connected (Supabase) ⚡️
        </p>
      </header>

      {/* サマリー（統計）カード */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
        <div
          style={{
            flex: 1,
            padding: '15px',
            background: '#fdf2f8',
            borderRadius: '8px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '12px', color: '#be185d' }}>総参戦回数</div>
          <div
            style={{ fontSize: '24px', fontWeight: 'bold', color: '#9d174d' }}
          >
            {logs.length} 回
          </div>
        </div>
        <div
          style={{
            flex: 1,
            padding: '15px',
            background: '#f0fdf4',
            borderRadius: '8px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '12px', color: '#15803d' }}>
            使ったチケット代合計
          </div>
          <div
            style={{ fontSize: '24px', fontWeight: 'bold', color: '#166534' }}
          >
            ¥{totalPrice.toLocaleString()}
          </div>
        </div>
      </div>

      {/* 入力 / 編集フォーム */}
      <section
        style={{
          background: editingId ? '#fff7ed' : '#f9fafb',
          border: editingId ? '2px solid #f97316' : '1px solid #e5e7eb',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '30px',
          transition: 'all 0.3s',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '15px',
          }}
        >
          <h2
            style={{
              fontSize: '18px',
              margin: 0,
              color: editingId ? '#c2410c' : '#111',
            }}
          >
            {editingId ? '✏️ 参戦ログを編集する' : '➕ 参戦履歴を追加する'}
          </h2>
          {editingId && (
            <button
              onClick={handleCancelEdit}
              style={{
                background: '#6b7280',
                color: '#fff',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              キャンセル
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 1,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
            <input
              type="text"
              name="group"
              placeholder="グループ名 (例: ○○少女)"
              value={form.group}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 1,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              name="title"
              placeholder="イベント名 / ツアー名"
              value={form.title}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 2,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
            <input
              type="text"
              name="member"
              placeholder="推しメン"
              value={form.member}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 1,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="text"
              name="venue"
              placeholder="会場 (例: Zepp Haneda)"
              value={form.venue}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 2,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
            <input
              type="number"
              name="price"
              placeholder="チケット代 (円)"
              value={form.price}
              onChange={handleChange}
              style={{
                padding: '8px',
                flex: 1,
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
            />
          </div>
          <textarea
            name="memo"
            placeholder="感想、整理番号、セットリストなど"
            value={form.memo}
            onChange={handleChange}
            rows={3}
            style={{
              padding: '8px',
              borderRadius: '4px',
              border: '1px solid #ccc',
            }}
          />
          <button
            type="submit"
            style={{
              background: editingId ? '#f97316' : '#ec4899',
              color: '#fff',
              padding: '10px',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            {editingId ? '変更を更新して保存' : 'Supabaseにデータを保存'}
          </button>
        </form>
      </section>

      {/* 参戦履歴一覧 */}
      <section>
        <h2 style={{ fontSize: '18px', marginBottom: '15px' }}>
          📋 参戦ログ一覧
        </h2>
        {loading ? (
          <p>データを読み込み中...</p>
        ) : logs.length === 0 ? (
          <p style={{ color: '#888' }}>
            まだ参戦ログがありません。上のフォームから追加してください！
          </p>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              style={{
                border:
                  editingId === log.id
                    ? '2px solid #f97316'
                    : '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '15px',
                marginBottom: '15px',
                background: '#fff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                position: 'relative',
              }}
            >
              {/* 操作ボタンエリア */}
              <div
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  display: 'flex',
                  gap: '8px',
                }}
              >
                <button
                  onClick={() => handleStartEdit(log)}
                  style={{
                    border: '1px solid #f97316',
                    background: '#fff7ed',
                    color: '#c2410c',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  ✏️ 編集
                </button>
                <button
                  onClick={() => handleDelete(log.id)}
                  style={{
                    border: '1px solid #fee2e2',
                    background: '#fef2f2',
                    color: '#dc2626',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  ✖ 削除
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '15px',
                  color: '#666',
                  fontSize: '12px',
                }}
              >
                <span>📅 {log.date}</span>
                <span>📍 {log.venue || '会場未設定'}</span>
              </div>
              <h3
                style={{
                  margin: '5px 0',
                  fontSize: '16px',
                  color: '#111',
                  paddingRight: '120px',
                }}
              >
                {log.title}
              </h3>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  margin: '5px 0',
                  fontSize: '14px',
                }}
              >
                <span
                  style={{
                    background: '#fce7f3',
                    color: '#be185d',
                    padding: '2px 8px',
                    borderRadius: '12px',
                  }}
                >
                  {log.group}
                </span>
                {log.member && (
                  <span
                    style={{
                      background: '#f3e8ff',
                      color: '#6b21a8',
                      padding: '2px 8px',
                      borderRadius: '12px',
                    }}
                  >
                    推し: {log.member}
                  </span>
                )}
                <span
                  style={{
                    marginLeft: 'auto',
                    fontWeight: 'bold',
                    color: '#059669',
                  }}
                >
                  ¥{Number(log.price).toLocaleString()}
                </span>
              </div>
              {log.memo && (
                <p
                  style={{
                    fontSize: '13px',
                    color: '#4b5563',
                    background: '#f9fafb',
                    padding: '8px',
                    borderRadius: '4px',
                    margin: '8px 0 0 0',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {log.memo}
                </p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
