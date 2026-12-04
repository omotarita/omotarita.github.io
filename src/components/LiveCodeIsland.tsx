import { useState } from 'react';
import { LiveProvider, LiveEditor, LivePreview, LiveError } from 'react-live';
import * as React from 'react';

type Props = { language: 'html' | 'jsx'; code: string; editable?: boolean; showCode?: boolean };

const scope = {
  React,
  useState: React.useState,
  useEffect: React.useEffect,
  useRef: React.useRef,
  useMemo: React.useMemo,
  useCallback: React.useCallback,
  useReducer: React.useReducer,
  useContext: React.useContext,
  createContext: React.createContext,
};

export default function LiveCodeIsland({ language, code, editable = true, showCode = true }: Props) {
  if (language === 'html') return <HtmlSnippet code={code} editable={editable} showCode={showCode} />;
  return (
    <div className="live-code">
      <LiveProvider code={code.trim()} scope={scope} noInline={/render\(/.test(code)} enableTypeScript={false}>
        <div className="live-code-preview">
          <LivePreview />
          <LiveError className="live-code-error" />
        </div>
        {showCode && <LiveEditor disabled={!editable} className="live-code-editor" />}
      </LiveProvider>
    </div>
  );
}

function HtmlSnippet({ code, editable, showCode }: { code: string; editable: boolean; showCode: boolean }) {
  const [src, setSrc] = useState(code);
  return (
    <div className="live-code">
      <div className="live-code-preview">
        {/* sandboxed: snippet scripts run, but isolated from the site */}
        <iframe
          title="Live HTML example"
          sandbox="allow-scripts"
          srcDoc={src}
          style={{ width: '100%', minHeight: 160, border: 0 }}
        />
      </div>
      {!showCode ? null : editable ? (
        <textarea
          className="live-code-editor live-code-textarea"
          value={src}
          spellCheck={false}
          onChange={(e) => setSrc(e.target.value)}
        />
      ) : (
        <pre className="live-code-editor">{code}</pre>
      )}
    </div>
  );
}
