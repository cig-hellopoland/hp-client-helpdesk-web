import React from 'react';
import { describe, day, stamp, money } from './voucher';

const css = `
.gv-panel{padding:22px;font:14px/1.5 Roboto,Arial,sans-serif;color:#273348;min-width:0}
.gv-panel *{box-sizing:border-box}
.gv-panel h1{font-size:23px;margin:0 0 16px;font-weight:500}
.gv-panel h2{font-size:18px;margin:0 0 14px;font-weight:500}
.gv-panel h3{font-size:15px;margin:20px 0 8px;font-weight:600}
.gv-panel .gv-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:10px 0 16px}
.gv-panel .gv-card{margin-top:16px;background:#fff;border-radius:4px;padding:18px;box-shadow:0 1px 5px #0002;min-width:0;overflow-wrap:anywhere}
.gv-panel .gv-field{display:flex;flex-direction:column;gap:5px;font-weight:500;max-width:100%;min-width:0;font-size:13px}
.gv-panel input:not([type=checkbox]),.gv-panel select{border:1px solid #acb3bc;background:#fff;border-radius:4px;font:400 14px Roboto,Arial,sans-serif;color:#162338;height:38px;min-width:0;max-width:100%;padding:6px 9px}
.gv-panel input[type=checkbox]{width:17px;height:17px;vertical-align:middle;accent-color:#c71938}
.gv-panel .gv-check{display:inline-flex;align-items:center;gap:6px;margin:5px 12px 5px 0;min-height:32px}
.gv-panel .gv-btn{cursor:pointer;min-height:36px;padding:7px 12px;color:#a6102c;background:white;border-radius:4px;border:1px solid #c12640;font:500 14px Roboto,Arial,sans-serif}
.gv-panel .gv-primary{background:#c71938;color:white}
.gv-panel .gv-btn:hover{box-shadow:0 1px 5px #0003}
.gv-panel .gv-btn:disabled{opacity:.5;cursor:default}
.gv-panel .gv-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(204px,100%),1fr));gap:14px 18px;margin-bottom:16px}
.gv-panel .gv-grid small{display:block;color:#546176;font-size:12px}
.gv-panel .gv-grid b{font-size:15px;font-weight:500}
.gv-panel .gv-table{overflow:auto;max-width:100%;max-height:60vh}
.gv-panel table{width:100%;font-size:13px;border-collapse:separate;border-spacing:0}
.gv-panel th,.gv-panel td{text-align:left;padding:10px 12px;border-bottom:1px solid #e0e3e7;white-space:nowrap;font-variant-numeric:tabular-nums}
.gv-panel th{font-size:12px;color:#47556b;position:sticky;top:0;background:#f2f4f7;z-index:1}
.gv-panel .gv-table tr:hover{background:#fff8f8}
.gv-panel .gv-note{background:#eef4fb;padding:12px 15px;border-radius:4px;margin:12px 0;overflow-wrap:anywhere}
.gv-panel .gv-warn{background:#fff1df;color:#793900}
.gv-panel .gv-error{background:#fff0f2;color:#8f0d26}
.gv-panel .gv-green{background:#e8f6ef;color:#155731}
.gv-panel .gv-link{border:0;background:none;color:#a5102b;cursor:pointer;font:inherit;text-decoration:underline;padding:4px 0}
.gv-panel nav{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid #ccd1d9}
.gv-panel nav button{border:0;border-bottom:3px solid transparent;padding:12px;background:transparent;color:#465066;cursor:pointer;font:500 14px Roboto,Arial,sans-serif}
.gv-panel nav [aria-pressed=true]{border-color:#d11e41;color:#ac1133}
.gv-panel .gv-flash{position:sticky;top:64px;z-index:3;box-shadow:0 1px 5px #0002}
.gv-panel .gv-policies{scroll-margin-top:78px}
.gv-panel .gv-policy-actions,.gv-panel .gv-preview-title{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap}
.gv-panel .gv-policy-actions .gv-link{min-height:32px;text-decoration:none}
.gv-panel .gv-policy-actions .gv-link:hover{text-decoration:underline}
.gv-panel .gv-policies td:nth-child(6){max-width:320px;min-width:120px;white-space:normal}
.gv-panel .gv-preview-title{justify-content:space-between;margin-bottom:12px}
.gv-panel .gv-preview-title h3{margin:0}
.gv-panel .gv-policy-preview{padding:16px;border:1px solid #d5dee6;border-radius:6px}
.gv-panel .gv-policy-preview .gv-grid{grid-template-columns:repeat(auto-fit,minmax(min(224px,100%),1fr))}
.gv-panel .gv-policy-preview .gv-policy-actions{border-top:1px solid #dce5eb;padding-top:8px;margin-top:12px}
.gv-panel .gv-sight-names{white-space:normal;min-width:160px;max-width:400px;margin:0;padding-left:22px;line-height:1.75}
.gv-panel .gv-policy-preview .gv-sight-names{max-width:100%;columns:300px;column-gap:32px}
.gv-panel .gv-featured{margin:22px 0;max-width:1480px}
.gv-panel .gv-featured h3{font-size:16px;margin:0}
.gv-panel .gv-featured p{margin:4px 0 14px;color:#516073}
.gv-panel .gv-featured small{display:block;color:#546176;font-size:13px;margin:10px 0 0}
.gv-panel .gv-picker{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:16px}
.gv-panel .gv-pick-panel{border:1px solid #d6e0e7;border-radius:7px;min-width:0;overflow:hidden}
.gv-panel .gv-pick-head{background:#f5f8fb;padding:12px 14px;border-bottom:1px solid #dce5eb}
.gv-panel .gv-picked .gv-pick-head{background:#f0f8f6}
.gv-panel .gv-pick-title{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:5px;margin-bottom:8px;font-size:15px}
.gv-panel .gv-pick-title span{font-size:12px;font-weight:600;background:#e4ebf3;border-radius:12px;padding:3px 10px;color:#40536a}
.gv-panel .gv-picked .gv-pick-title span{background:#d4ede6;color:#146453}
.gv-panel .gv-pick-hint{min-height:38px;display:flex;gap:8px;align-items:center;font-size:13px;color:#41556b}
.gv-panel .gv-pick-hint span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gv-panel .gv-find{position:relative}
.gv-panel .gv-find input[type=search]{width:100%;padding-left:34px;border-color:#bbc9d7}
.gv-panel .gv-find:before,.gv-panel .gv-find:after{content:'';position:absolute;pointer-events:none}
.gv-panel .gv-find:before{left:12px;top:11px;width:9px;height:9px;border:2px solid #617588;border-radius:50%}
.gv-panel .gv-find:after{left:22px;top:24px;width:7px;height:2px;background:#617588;transform:rotate(45deg)}
.gv-panel .gv-choices{margin:0;padding:0;list-style:none;max-height:348px;overflow:auto;overscroll-behavior:contain}
.gv-panel .gv-choices li{display:flex;align-items:center;gap:10px;min-height:58px;padding:8px 14px;border-bottom:1px solid #e8edf2}
.gv-panel .gv-choices li:last-child{border-bottom:0}
.gv-panel .gv-choices li:is(:hover,:focus-within){background:#f6f9fc}
.gv-panel .gv-sight-info{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
.gv-panel .gv-sight-info a{border-radius:5px;text-decoration:none}
.gv-panel .gv-sight-info a:hover{box-shadow:0 0 0 1px #047469}
.gv-panel .gv-sight-label{min-width:0;flex:1;line-height:1.35;overflow-wrap:anywhere}
.gv-panel .gv-sight-label strong{display:block;font-weight:500}
.gv-panel .gv-sight-label span,.gv-panel .gv-sight-label em{font-size:12px;color:#54657b}
.gv-panel .gv-sight-label em{display:inline-block;font-style:normal;background:#fff2d6;color:#84480d;padding:1px 5px;border-radius:4px;margin-left:6px}
.gv-panel .gv-choices button{cursor:pointer;min-height:34px;border-radius:5px;background:white;font:500 13px Roboto,Arial,sans-serif}
.gv-panel .gv-choices .gv-add{color:#ae1634;border:1px solid #e3a8b4;padding:0 12px}
.gv-panel .gv-add:before{content:'+';font-size:16px;margin-right:5px}
.gv-panel .gv-choices .gv-add:hover{background:#b71938;color:white}
.gv-panel .gv-choices .gv-added{border:0;background:transparent;color:#156551;cursor:default}
.gv-panel .gv-added:before{content:'✓';margin-right:5px}
.gv-panel .gv-choices button:disabled:not(.gv-added){opacity:.42;cursor:default}
.gv-panel .gv-choices select{font-size:13px;width:56px;padding:4px 6px;color:#274861;background:#f6f9fc;border-color:#cddae4;height:34px}
.gv-panel .gv-pick-tools{display:flex;gap:4px}
.gv-panel .gv-pick-tools button{border:1px solid #cfdae3;color:#26435e;padding:0;width:34px;font-size:18px;line-height:1}
.gv-panel .gv-pick-tools .gv-remove{margin-left:4px;font-size:22px;color:#a6102c;border-color:transparent;background:transparent}
.gv-panel .gv-pick-tools button:enabled:hover{background:#e2ebf5}
.gv-panel .gv-pick-tools .gv-remove:enabled:hover{background:#fce7eb}
.gv-panel .gv-picker :focus-visible{outline:2px solid #047469;outline-offset:1px}
.gv-panel .gv-picker .gv-pick-empty{padding:32px 18px;text-align:center;color:#4b6176;max-width:380px;margin:0 auto}
.gv-panel .gv-pick-empty strong{display:block;color:#273348;margin-bottom:6px}
@media(max-width:940px){.gv-panel .gv-picker{grid-template-columns:1fr;gap:12px}.gv-panel .gv-choices{max-height:260px}}
@media(max-width:640px){.gv-panel .gv-choices li{gap:6px;padding:8px;flex-wrap:wrap}.gv-panel ol.gv-choices li{display:grid;grid-template-columns:auto minmax(0,1fr)}.gv-panel .gv-pick-tools{grid-column:2;justify-content:end}.gv-panel .gv-pick-head{padding:10px}}
@media(max-width:640px){.gv-panel{padding:10px}.gv-panel .gv-card{padding:12px}.gv-panel nav button{padding:10px 7px}.gv-panel .gv-field{width:100%}}
@media(max-width:480px){.gv-panel .gv-sight-info{gap:7px}.gv-panel .gv-choices .gv-add{padding:0 6px}.gv-panel .gv-choices .gv-sight-info a span{width:56px!important}}
`;
export const Style = () => <style>{css}</style>;
export const Button = ({ children, main, link, ...props }) => (
  <button type="button" className={link ? 'gv-link' : main ? 'gv-btn gv-primary' : 'gv-btn'} {...props}>
    {children}
  </button>
);
export const Check = ({ label, checked, onChange, disabled }) => (
  <label className="gv-check">
    <input
      type="checkbox"
      checked={!!checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    {label}
  </label>
);
export function Field({ label, value, onChange, options, ...props }) {
  const change = (e) => onChange(e.target.value);
  return (
    <label className="gv-field">
      {label}
      {options ? (
        <select value={value} onChange={change} {...props}>
          {options.map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      ) : (
        <input value={value == null ? '' : value} onChange={change} {...props} />
      )}
    </label>
  );
}
export function Table({ cols, rows, empty = 'Brak wyników.' }) {
  if (!rows || !rows.length) return <p>{empty}</p>;
  return (
    <div className="gv-table">
      <table>
        <thead>
          <tr>
            {cols.map(([title]) => (
              <th key={title}>{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {cols.map(([title, read]) => {
                const value = typeof read === 'function' ? read(r) : r[read];
                return <td key={title}>{value == null || value === '' ? '—' : value}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const Info = ({ fields }) => (
  <div className="gv-grid">
    {fields.map(([title, v]) => (
      <div key={title}>
        <small>{title}</small>
        <b>{v == null ? '—' : v}</b>
      </div>
    ))}
  </div>
);
export const status = (row) => describe(row.state);
export const amount = (k) => (r) => money(r[k]);
export const created = (r) => stamp(r.createdAt);
export const valid = (r) => day(r.validThrough);
export const Pager = ({ cursor, more, busy }) =>
  cursor ? (
    <div className="gv-bar">
      <Button disabled={busy} onClick={() => more(cursor)}>
        Wczytaj więcej
      </Button>
    </div>
  ) : null;
export const Jobs = ({ rows }) => (
  <div>
    <h3>Wysyłka i przetwarzanie</h3>
    <Table
      rows={rows}
      cols={[
        ['Zadanie', (r) => describe(r.kind)],
        ['Utworzono', created],
        ['Stan', status],
        ['Próby', 'attempts'],
        ['Zakończono', (r) => stamp(r.finishedAt)],
        ['Ostatni błąd', 'lastErrorCode'],
      ]}
    />
  </div>
);
