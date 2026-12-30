import { useEffect, useState } from 'react';
import { FolderUp, RefreshCw, Search, Trash2, Upload, FileText, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialInput } from '../ui/Input';
import { SectionKicker } from '../ui/Interactive';
import {
  askVaultRag,
  deleteVaultDocument,
  fetchVaultDocuments,
  generateVaultPractice,
  reindexVaultDocument,
  uploadVaultFiles,
} from '../../services/vaultAndTutorApi';

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function KnowledgeVaultPanel({ lamp = false }) {
  const [docs, setDocs] = useState([]);
  const [syllabus, setSyllabus] = useState({ covered: [], gaps: [] });
  const [collectionName, setCollectionName] = useState('General');
  const [subject, setSubject] = useState('Software Engineering');
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [query, setQuery] = useState('');
  const [ragAnswer, setRagAnswer] = useState(null);
  const [practiceItems, setPracticeItems] = useState([]);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState(null);

  const load = () => {
    fetchVaultDocuments()
      .then((res) => {
        setDocs(res.documents || []);
        setSyllabus(res.syllabusComparison || { covered: [], gaps: [] });
      })
      .catch((err) => setNotice({ ok: false, text: err.message }));
  };

  useEffect(() => {
    load();
  }, []);

  const handleFilesSelected = async (e) => {
    const fileList = Array.from(e.target.files || []).slice(0, 10);
    if (fileList.length === 0) return;
    setBusy('upload');
    setNotice(null);
    try {
      const payloadFiles = await Promise.all(
        fileList.map(async (f) => ({
          title: f.name.replace(/\.[^.]+$/, ''),
          filename: f.name,
          folderPath: f.webkitRelativePath || '',
          base64Content: await readFileAsBase64(f),
        })),
      );
      await uploadVaultFiles({ files: payloadFiles, collectionName, subject });
      setNotice({ ok: true, text: `Indexed ${payloadFiles.length} document(s) into your Knowledge Vault.` });
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setBusy('');
      e.target.value = '';
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (query.trim().length < 4) return;
    setBusy('ask');
    setNotice(null);
    try {
      const res = await askVaultRag({ query, documentIds: selectedDocIds });
      setRagAnswer(res);
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setBusy('');
    }
  };

  const handlePractice = async (kind) => {
    setBusy(`prac_${kind}`);
    try {
      const res = await generateVaultPractice({ documentIds: selectedDocIds, kind });
      setPracticeItems(res.items || []);
    } catch (err) {
      setNotice({ ok: false, text: err.message });
    } finally {
      setBusy('');
    }
  };

  const toggleSelect = (id) => {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const mutedText = lamp ? 'text-obsidian-muted' : 'text-ink-secondary';
  const borderCls = lamp ? 'border-obsidian-rule' : 'border-rule';
  const surfaceCls = lamp ? 'bg-obsidian-soft/60 border-obsidian-rule' : 'bg-paper-elevated border-rule';

  return (
    <div className="space-y-12">
      <div className={`border-b pb-6 ${borderCls}`}>
        <SectionKicker index="Knowledge Vault" label="Smart Search & Study Assistant" inverted={lamp} className="mb-3" />
        <h2 className={`type-section mb-2 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
          Ask your own notes, PDFs, and code.
        </h2>
        <p className={`text-[14.5px] max-w-[60ch] ${mutedText}`}>
          Upload PDFs, DOCX, TXT, Markdown, or source-code files (multiple files or entire folders). Every passage stays isolated to your account with page & section citations.
        </p>
      </div>

      {/* Upload & Organize Controls */}
      <div className={`border p-6 space-y-5 ${surfaceCls}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <EditorialInput label="Collection" value={collectionName} onChange={(e) => setCollectionName(e.target.value)} inverted={lamp} />
          <EditorialInput label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} inverted={lamp} />
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="inline-flex items-center gap-2 border border-rule px-4 py-2.5 text-[13px] cursor-pointer hover:border-amber transition-colors">
            <Upload className="h-4 w-4 text-amber" strokeWidth={1.4} />
            <span>{busy === 'upload' ? 'Indexing…' : 'Upload files (PDF, DOCX, MD, code)'}</span>
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md,.markdown,.js,.jsx,.ts,.tsx,.py,.sql,.java"
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>

          <label className="inline-flex items-center gap-2 border border-rule px-4 py-2.5 text-[13px] cursor-pointer hover:border-amber transition-colors">
            <FolderUp className="h-4 w-4 text-amber" strokeWidth={1.4} />
            <span>Upload folder</span>
            <input
              type="file"
              webkitdirectory=""
              directory=""
              multiple
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>
        </div>

        {notice && (
          <p className={`flex items-center gap-2 text-[13px] ${notice.ok ? 'text-verdigris' : 'text-sienna'}`}>
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{notice.text}</span>
          </p>
        )}
      </div>

      {/* Document Ledger */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={`type-kicker ${mutedText}`}>Indexed Documents ({docs.length})</p>
          {docs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={lamp ? 'inverted-outline' : 'secondary'} onClick={() => handlePractice('quiz')} disabled={Boolean(busy)}>
                Quiz from selected
              </Button>
              <Button size="sm" variant={lamp ? 'inverted-outline' : 'secondary'} onClick={() => handlePractice('conceptual')} disabled={Boolean(busy)}>
                Conceptual Qs
              </Button>
              <Button size="sm" variant={lamp ? 'inverted-outline' : 'secondary'} onClick={() => handlePractice('code_comprehension')} disabled={Boolean(busy)}>
                Code comprehension
              </Button>
            </div>
          )}
        </div>

        {docs.length > 0 ? (
          <ul className={`border-t divide-y ${borderCls} ${lamp ? 'divide-obsidian-rule' : 'divide-rule-subtle'}`}>
            {docs.map((doc) => {
              const checked = selectedDocIds.includes(doc._id);
              return (
                <li key={doc._id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <label className="flex items-start gap-3 cursor-pointer min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(doc._id)}
                      className="mt-1 accent-[var(--color-amber)]"
                    />
                    <div className="min-w-0">
                      <p className={`inline-flex items-center gap-2 font-medium text-[14.5px] ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                        <FileText className="h-3.5 w-3.5 text-amber" />
                        <span className="truncate">{doc.title}</span>
                      </p>
                      <p className={`text-[12px] ${mutedText}`}>
                        {doc.collectionName} · {doc.subject} · {doc.fileType.toUpperCase()} · {doc.pageCount}p · {doc.chunkCount} chunks ·{' '}
                        <span className="font-index uppercase">{doc.indexStatus}</span>
                      </p>
                    </div>
                  </label>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      title="Re-index"
                      onClick={() => reindexVaultDocument(doc._id).then(load)}
                      className={`${mutedText} hover:text-amber cursor-pointer`}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => deleteVaultDocument(doc._id).then(load)}
                      className={`${mutedText} hover:text-sienna cursor-pointer`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={`font-editorial italic text-[17px] ${mutedText}`}>
            No documents uploaded yet. Add lecture notes, PDFs, or code files above.
          </p>
        )}
      </div>

      {/* Grounded RAG Q&A */}
      <form onSubmit={handleAsk} className={`border-t pt-8 space-y-4 ${borderCls}`}>
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <EditorialInput
            label="Ask your Knowledge Vault"
            placeholder="e.g., How should I handle invalidation when caching API reads?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            inverted={lamp}
          />
          <Button type="submit" variant={lamp ? 'inverted' : 'primary'} disabled={busy === 'ask'}>
            <Search className="h-4 w-4" strokeWidth={1.5} />
            <span>{busy === 'ask' ? 'Retrieving…' : 'Ask with citations'}</span>
          </Button>
        </div>

        {ragAnswer && (
          <div className={`border p-6 space-y-4 ${surfaceCls}`}>
            <p className={`font-index text-[10.5px] uppercase ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>
              {ragAnswer.cached ? 'Cached answer' : 'Grounded in your notes'}
            </p>
            <p className={`text-[15px] leading-[1.7] whitespace-pre-line ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
              {ragAnswer.answer}
            </p>
            {ragAnswer.citations?.length > 0 && (
              <div className={`border-t pt-4 space-y-2 ${borderCls}`}>
                <p className={`type-kicker ${mutedText}`}>Citations</p>
                {ragAnswer.citations.map((c, i) => (
                  <p key={i} className={`font-mono text-[11.5px] ${mutedText}`}>
                    [{i + 1}] {c.documentTitle} ({c.filename}) · p.{c.pageNumber} · {c.sectionHeading}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Generated Practice Prompts */}
      {practiceItems.length > 0 && (
        <div className={`border-t pt-8 space-y-4 ${borderCls}`}>
          <p className={`type-kicker ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>Generated from your documents</p>
          {practiceItems.map((it) => (
            <div key={it.id} className={`border p-5 space-y-2 ${surfaceCls}`}>
              <p className={`font-index text-[10.5px] uppercase ${mutedText}`}>{it.citation}</p>
              <p className={`font-editorial text-[19px] ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>{it.prompt}</p>
            </div>
          ))}
        </div>
      )}

      {/* Syllabus vs Profile Topic Comparison */}
      {(syllabus.covered?.length > 0 || syllabus.gaps?.length > 0) && (
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 border-t pt-8 ${borderCls}`}>
          <div>
            <p className="type-kicker text-verdigris mb-2">Covered topics in your profile</p>
            <p className="text-[14px]">{syllabus.covered.join(' · ') || 'None yet'}</p>
          </div>
          <div>
            <p className="type-kicker text-sienna mb-2">Vault topics not yet in your profile</p>
            <p className="text-[14px]">{syllabus.gaps.join(' · ') || 'All vault topics covered'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
