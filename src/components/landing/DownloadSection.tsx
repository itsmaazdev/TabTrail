import { useState } from 'react';
import { Check, Copy, Download, Laptop, Package, Sparkles } from 'lucide-react';
import { DOWNLOAD_SECTION, OS_DOWNLOADS } from '../../content/landing';
import type { OsId } from '../../lib/usePwaInstall';
import { usePwaInstall } from '../../lib/usePwaInstall';

function OsBrandIcon({ os }: { os: OsId }) {
  if (os === 'macos') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.33c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.48-.62.72-1.17 1.89-1.02 3.01 1.1.09 2.2-.53 2.88-1.36" />
      </svg>
    );
  }
  if (os === 'windows') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M2 3.5 10.5 2.3v8.4H2V3.5Zm9.7-1.4L22 .7v10h-10.3V2.1ZM2 12.3h8.5v8.4L2 19.5v-7.2Zm9.7 0H22v10l-10.3-1.4v-8.6Z" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}

const OS_DISPLAY_LABEL: Record<OsId, string> = {
  macos: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
};

export default function DownloadSection() {
  const { detectedOs, canPromptInstall, isInstalled, triggerInstall } = usePwaInstall();
  const [copiedOs, setCopiedOs] = useState<OsId | null>(null);

  async function handleCopyCli(os: OsId, command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedOs(os);
      window.setTimeout(() => {
        setCopiedOs((curr) => (curr === os ? null : curr));
      }, 1800);
    } catch {
      // Clipboard may be unavailable in non-HTTPS test environments
    }
  }

  return (
    <section
      id="download"
      aria-labelledby="download-heading"
      className="mx-auto w-full max-w-6xl border-t border-[var(--border-subtle)] px-6 py-16 md:py-24"
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-plum)]">
            {DOWNLOAD_SECTION.eyebrow}
          </p>
          <h2
            id="download-heading"
            className="mt-3 font-editorial text-3xl font-bold leading-[1.15] text-[var(--text-primary)] sm:text-4xl"
          >
            {DOWNLOAD_SECTION.headline}
          </h2>
          <p className="mt-3 text-base leading-[1.65] text-[var(--text-secondary)]">
            {DOWNLOAD_SECTION.subtext}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-xs">
            <Laptop size={13} className="text-[var(--text-plum)]" aria-hidden="true" />
            <span>
              Detected OS:{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                {OS_DISPLAY_LABEL[detectedOs]}
              </strong>
            </span>
          </span>

          {canPromptInstall && (
            <button
              type="button"
              onClick={() => void triggerInstall()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-plum)] px-4 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[var(--accent-plum-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>Install Desktop App</span>
            </button>
          )}

          {isInstalled && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-pill-mint)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-mint)]">
              <Check size={12} aria-hidden="true" />
              <span>Installed as App</span>
            </span>
          )}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {OS_DOWNLOADS.map((option) => {
          const isCurrentOs = option.id === detectedOs;
          const isCopied = copiedOs === option.id;

          return (
            <article
              key={option.id}
              data-detected-os={isCurrentOs ? 'true' : undefined}
              className={`flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-6 transition-shadow ${
                isCurrentOs
                  ? 'border-[var(--accent-plum)]/45 shadow-[0_16px_40px_-22px_rgba(82,30,130,0.28)]'
                  : 'border-[var(--border-subtle)] shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        isCurrentOs
                          ? 'bg-[#2A0F42] text-white'
                          : 'bg-[var(--bg-pill-lavender)] text-[var(--text-plum)]'
                      }`}
                    >
                      <OsBrandIcon os={option.id} />
                    </span>
                    <div>
                      <h3 className="font-editorial text-xl font-bold text-[var(--text-primary)]">
                        {option.name}
                      </h3>
                      <p className="font-editorial-mono text-[11px] text-[var(--text-muted)]">
                        {option.badge}
                      </p>
                    </div>
                  </div>

                  {isCurrentOs && (
                    <span className="rounded-full bg-[var(--bg-pill-mint)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-mint)]">
                      Your OS
                    </span>
                  )}
                </div>

                <p className="mt-4 text-sm leading-[1.65] text-[var(--text-secondary)]">
                  {option.summary}
                </p>

                {/* Primary & Secondary Real Downloads */}
                <div className="mt-5 space-y-2.5">
                  <a
                    href={option.offlineHref}
                    download={option.offlineFilename}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      isCurrentOs
                        ? 'bg-[var(--accent-plum)] text-white hover:bg-[var(--accent-plum-hover)]'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-plum-deep)] hover:border-[var(--accent-plum)]/40 hover:bg-[var(--bg-pill-lavender)]'
                    }`}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>{option.offlineLabel}</span>
                  </a>

                  <a
                    href={option.archiveHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <Package size={13} aria-hidden="true" />
                    <span>{option.archiveLabel}</span>
                  </a>
                </div>
              </div>

              {/* PWA Hint + Copyable Local Run Command */}
              <div className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Desktop app: <span className="text-[var(--text-secondary)]">{option.pwaHint}</span>
                </p>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
                  <code className="min-w-0 truncate font-editorial-mono text-[11px] text-[var(--text-secondary)]">
                    {option.cliCommand}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyCli(option.id, option.cliCommand)}
                    aria-label={`Copy ${option.name} install command`}
                    title={`Copy ${option.name} command`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-editorial-mono text-[10px] font-medium text-[var(--text-plum)] transition-colors hover:bg-[var(--bg-pill-lavender)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    {isCopied ? (
                      <>
                        <Check size={11} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={11} aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
