import { useRef, useState } from "react";
import Papa from "papaparse";

const maxFileSizeBytes = 5 * 1024 * 1024;
const previewLimit = 8;

interface CsvPreview {
  fileName: string;
  headers: string[];
  rows: string[][];
  recordCount: number;
  fileSize: number;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readCsv(file: File): Promise<CsvPreview> {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    throw new Error("Choose a CSV file. Excel files are not supported yet.");
  }
  if (file.size > maxFileSizeBytes) {
    throw new Error("This file is larger than the 5 MB preview limit.");
  }
  if (file.size === 0) {
    throw new Error("This file is empty. Choose a CSV with a header row.");
  }

  const parsed = Papa.parse<string[]>(await file.text(), {
    skipEmptyLines: "greedy",
  });
  if (parsed.errors.length > 0) {
    throw new Error(`Could not read the CSV: ${parsed.errors[0].message}`);
  }

  const [headerRow, ...dataRows] = parsed.data;
  if (!headerRow || headerRow.length === 0) {
    throw new Error("The CSV must include a header row.");
  }

  const headers = headerRow.map((header) => header.trim().replace(/^\uFEFF/, ""));
  if (headers.some((header) => header.length === 0)) {
    throw new Error("Every column needs a name in the header row.");
  }
  const normalizedHeaders = headers.map((header) => header.toLocaleLowerCase());
  if (new Set(normalizedHeaders).size !== normalizedHeaders.length) {
    throw new Error("Column names must be unique.");
  }

  const invalidRow = dataRows.findIndex((row) => row.length !== headers.length);
  if (invalidRow !== -1) {
    throw new Error(
      `Row ${invalidRow + 2} has ${dataRows[invalidRow].length} columns; expected ${headers.length}.`,
    );
  }
  if (dataRows.length === 0) {
    throw new Error("The CSV has headers but no data rows to preview.");
  }

  return {
    fileName: file.name,
    headers,
    rows: dataRows.slice(0, previewLimit),
    recordCount: dataRows.length,
    fileSize: file.size,
  };
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M16 3.8c-3.1 4.2-8.2 9.5-8.2 15.1a8.2 8.2 0 0 0 16.4 0C24.2 13.3 19.1 8 16 3.8Z"
          fill="currentColor"
        />
        <path
          d="M12.1 20.1c.3 2 1.8 3.4 4 3.7"
          stroke="#fff"
          strokeLinecap="round"
          strokeWidth="1.8"
        />
      </svg>
    </span>
  );
}

function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<CsvPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  async function selectFile(file?: File) {
    if (!file) return;
    setError(null);
    setPreview(null);
    setIsReading(true);
    try {
      setPreview(await readCsv(file));
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The file could not be previewed.",
      );
    } finally {
      setIsReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removeFile() {
    setPreview(null);
    setError(null);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#main" aria-label="FuelSense admin home">
          <BrandMark />
          <span>
            <strong>FuelSense</strong>
            <small>ADMIN WORKSPACE</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <a className="nav-item active" href="#upload" aria-current="page">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3.5 4.5h13M3.5 8.5h13M3.5 12.5h8M3.5 16.5h8" />
            <circle cx="15.5" cy="14.5" r="2.5" />
            <path d="M17.3 16.3 19 18" />
          </svg>
          <span>DOE data upload</span>
          <span className="nav-dot" />
        </a>

        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">
            i
          </span>
          <p>
            Uploads are preview-only here. Nothing is sent to the database.
          </p>
        </div>
        <div className="sidebar-footer">
          <span className="avatar">FS</span>
          <span>
            <strong>Admin workspace</strong>
            <small>Local preview</small>
          </span>
          <span className="footer-menu" aria-hidden="true">
            ···
          </span>
        </div>
      </aside>

      <main id="main" className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>DOE data upload</strong>
          </div>
          <div className="topbar-right">
            <span className="environment-badge">
              <span />
              PREVIEW MODE
            </span>
            <button
              className="help-button"
              type="button"
              onClick={() =>
                document
                  .getElementById("upload-guidance")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              <span aria-hidden="true">?</span>
              Help
            </button>
          </div>
        </header>

        <div className="page-wrap">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            WEEKLY DATA WORKFLOW
          </div>
          <div className="page-heading">
            <div>
              <h1>DOE data upload</h1>
              <p className="page-subtitle">
                Preview a weekly Davao City fuel-price file before it enters the
                FuelSense pipeline.
              </p>
            </div>
            <div className="region-pill">
              <span className="region-pin" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none">
                  <path
                    d="M13 6.7c0 3.7-5 7.3-5 7.3S3 10.4 3 6.7a5 5 0 1 1 10 0Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <circle cx="8" cy="6.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
              Davao City, Philippines
            </div>
          </div>

          <section className="workflow-card" aria-label="Weekly workflow">
            <div className="workflow-step complete">
              <span className="step-number">1</span>
              <span>
                <strong>Select file</strong>
                <small>Choose the DOE CSV</small>
              </span>
            </div>
            <span className="step-connector" />
            <div className={`workflow-step ${preview ? "complete" : "current"}`}>
              <span className="step-number">{preview ? "✓" : "2"}</span>
              <span>
                <strong>Review data</strong>
                <small>Check the local preview</small>
              </span>
            </div>
            <span className="step-connector" />
            <div className="workflow-step unavailable">
              <span className="step-number">3</span>
              <span>
                <strong>Publish update</strong>
                <small>Backend setup required</small>
              </span>
              <span className="lock-icon" aria-label="Unavailable">
                <svg viewBox="0 0 16 16" fill="none">
                  <rect x="3.3" y="7" width="9.4" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M5.2 7V5.1a2.8 2.8 0 0 1 5.6 0V7" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
            </div>
          </section>

          <div className="content-grid" id="upload">
            <section className="panel upload-panel">
              <div className="panel-heading">
                <div>
                  <div className="section-kicker">STEP 01 — DATA INTAKE</div>
                  <h2>Select a weekly price file</h2>
                </div>
                <span className="file-type-badge">CSV · MAX 5 MB</span>
              </div>

              <div
                className={`drop-zone ${isDragging ? "dragging" : ""} ${preview ? "has-file" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                  void selectFile(event.dataTransfer.files[0]);
                }}
              >
                {isReading ? (
                  <div className="drop-content">
                    <span className="spinner" />
                    <strong>Preparing your preview…</strong>
                    <span>Reading the file locally in your browser</span>
                  </div>
                ) : preview ? (
                  <div className="selected-file">
                    <span className="csv-icon">CSV</span>
                    <div className="selected-file-copy">
                      <strong>{preview.fileName}</strong>
                      <span>
                        {formatFileSize(preview.fileSize)} · {preview.recordCount}{" "}
                        data {preview.recordCount === 1 ? "row" : "rows"} found
                      </span>
                    </div>
                    <button
                      className="remove-file"
                      type="button"
                      onClick={removeFile}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="drop-content">
                    <span className="upload-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M12 15V4m0 0L7.8 8.2M12 4l4.2 4.2M5 14.5v3.7c0 .99.81 1.8 1.8 1.8h10.4c.99 0 1.8-.81 1.8-1.8v-3.7"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.7"
                        />
                      </svg>
                    </span>
                    <strong>Drop your DOE CSV file here</strong>
                    <span>or choose a file from your computer</span>
                    <label className="choose-file-button" htmlFor="csv-file">
                      Browse files
                    </label>
                  </div>
                )}
                <input
                  ref={inputRef}
                  id="csv-file"
                  className="visually-hidden"
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Choose a DOE fuel price CSV file"
                  onChange={(event) => void selectFile(event.target.files?.[0])}
                />
              </div>

              {error && (
                <div className="error-message" role="alert">
                  <span aria-hidden="true">!</span>
                  {error}
                </div>
              )}

              {preview && (
                <div className="preview-section">
                  <div className="preview-heading">
                    <div>
                      <div className="section-kicker">STEP 02 — REVIEW</div>
                      <h3>File preview</h3>
                    </div>
                    <span className="preview-count">
                      Showing {preview.rows.length} of {preview.recordCount}{" "}
                      rows
                    </span>
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th className="row-number">#</th>
                          {preview.headers.map((header, index) => (
                            <th key={`${header}-${index}`}>{header}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows.map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            <td className="row-number">
                              {String(rowIndex + 1).padStart(2, "0")}
                            </td>
                            {row.map((cell, cellIndex) => (
                              <td key={`${rowIndex}-${cellIndex}`}>
                                {cell || <span className="empty-cell">—</span>}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {preview.recordCount > preview.rows.length && (
                    <p className="table-note">
                      Preview only. The remaining rows are not shown.
                    </p>
                  )}
                  <div className="local-preview-note">
                    <span className="shield-icon" aria-hidden="true">
                      <svg viewBox="0 0 20 20" fill="none">
                        <path
                          d="M10 2.5 4 4.8v4.7c0 3.8 2.6 6.5 6 8 3.4-1.5 6-4.2 6-8V4.8l-6-2.3Z"
                          stroke="currentColor"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                        <path
                          d="m7.3 9.8 1.8 1.8 3.8-4"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </span>
                    <span>
                      <strong>Private preview.</strong> The file is read in this
                      browser only; it has not been uploaded.
                    </span>
                  </div>
                </div>
              )}

              <div className="publish-bar">
                <div className="publish-copy">
                  <span className="status-dot" />
                  <span>
                    <strong>Publishing is not connected</strong>
                    <small>
                      A secured import API and approved CSV format are needed
                      first.
                    </small>
                  </span>
                </div>
                <button className="publish-button" type="button" disabled>
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <rect x="3.3" y="7" width="9.4" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M5.2 7V5.1a2.8 2.8 0 0 1 5.6 0V7" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  Publish &amp; update forecast
                </button>
              </div>
            </section>

            <aside className="side-column">
              <section className="panel status-panel">
                <div className="panel-heading compact">
                  <div>
                    <div className="section-kicker">PIPELINE STATUS</div>
                    <h2>Not connected</h2>
                  </div>
                  <span className="status-icon" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none">
                      <path d="M10 2.3 18 16.5H2L10 2.3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
                      <path d="M10 7.2v4.2M10 14.1v.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                    </svg>
                  </span>
                </div>
                <p>
                  This preview cannot import data or generate forecasts. No
                  production changes can be made from this page.
                </p>
                <div className="status-divider" />
                <div className="status-row">
                  <span>File validation</span>
                  <span className="status-value available">
                    <i /> Local only
                  </span>
                </div>
                <div className="status-row">
                  <span>Admin authentication</span>
                  <span className="status-value pending">
                    <i /> Not configured
                  </span>
                </div>
                <div className="status-row">
                  <span>Forecast pipeline</span>
                  <span className="status-value pending">
                    <i /> Not connected
                  </span>
                </div>
              </section>

              <section className="guide-card" id="upload-guidance">
                <div className="guide-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 3 2.8 19h18.4L12 3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
                    <path d="M12 9v4.5M12 16.5v.1" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                  </svg>
                </div>
                <div className="guide-copy">
                  <h3>Before you publish</h3>
                  <p>
                    The import format and secure admin workflow are still being
                    set up. This preview helps inspect a CSV, but does not check
                    DOE-specific fields or update forecasts.
                  </p>
                  <a href="#upload" onClick={() => inputRef.current?.click()}>
                    Choose a CSV to preview <span aria-hidden="true">→</span>
                  </a>
                </div>
              </section>

              <section className="workflow-info">
                <div className="workflow-info-title">
                  <span className="info-bullet" />
                  Weekly workflow
                </div>
                <p>
                  Once connected, the admin process will validate DOE prices,
                  update the dataset, and calculate the next forecast with the
                  current model.
                </p>
                <div className="workflow-info-footer">
                  <span>Model retraining</span>
                  <strong>Separate scheduled task</strong>
                </div>
              </section>
            </aside>
          </div>

          <footer className="page-footer">
            <span>FuelSense Admin · Preview build</span>
            <span>Files stay in your browser until an import service is connected.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
