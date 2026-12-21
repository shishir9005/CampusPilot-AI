import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { GlassCard, GlassButton, GlassInput } from '../../components/glass';
import { apiClient } from '../../services/apiClient';
import { requestApi } from '../../services/domainServices';
import { NewRequestPage } from './NewRequestPage';

const examples = ['How do I report a broken dorm AC?', 'How do I request an enrollment certificate?', 'How do I connect to Wi-Fi?'];

export function AssistantPage() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState(null);

  async function run(payload) {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      if (!payload) {
        const list = await requestApi.list({ page_size: 50 });
        setTickets(list.results || list);
        return;
      }
      const { data } = await apiClient.post('/assistant/ask/', payload, { timeout: 90000 });
      if (payload.prepare_draft && !data.draft && !data.notice) {
        setError('No draft was prepared. Try again or open the manual request form.');
      }
      setResult(data);
      setTickets(null);
    } catch (err) {
      setError(err.response?.status === 400 ? 'For a draft, describe a broken dorm AC. For other topics, choose Search.' :
        'Could not complete this request. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (result?.draft) return <div className="space-y-4">
    <Evidence result={result} />
    <NewRequestPage draft={result.draft} onCancel={() => setResult(null)} />
  </div>;

  return <section className="max-w-3xl mx-auto space-y-5 break-words">
    <GlassCard>
      <h1 className="flex gap-2 items-center text-xl font-semibold"><Sparkles size={22}/>CampusPilot AI</h1>
      <p className="text-sm mt-2 mb-5">Find campus guidance, prepare a dorm AC repair draft or check a request.</p>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); run({ question }); }}>
        <GlassInput label="Your question" type="textarea" value={question} required maxLength={500}
          onChange={e => { setQuestion(e.target.value); setResult(null); setTickets(null); }}
          placeholder="What do you need help with?" disabled={busy}/>
        <div className="flex flex-wrap gap-2">
          {examples.map(q => <button key={q} type="button" disabled={busy} className="glass-subtle rounded-xl px-3 py-2 text-left text-xs"
            onClick={() => {setQuestion(q); setResult(null); setError(''); setTickets(null);}}>{q}</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <GlassButton type="submit" disabled={busy || !question.trim()}>Search</GlassButton>
          <GlassButton type="button" variant="secondary" disabled={busy || !question.trim()}
            onClick={() => run({ question, prepare_draft: true })}>Draft AC repair</GlassButton>
          <GlassButton type="button" variant="secondary" disabled={busy} onClick={() => run()}>Check status</GlassButton>
        </div>
      </form>
      <div aria-live="polite" className="mt-3 text-sm">
        {busy && 'Working on your request…'}
        {error && <p role="alert">{error}</p>}
        {tickets && <div className="space-y-2">{tickets.length ? 'Choose a request' : 'No requests found.'}
          {tickets.map(t => <button disabled={busy} key={t.id} className="block text-left underline"
            onClick={() => run({ question: 'Check request status', request_id: t.id })}>{t.reference_code} · {t.subject}</button>)}</div>}
      </div>
    </GlassCard>
    {result && <Evidence result={result}/>}
    <Link className="text-sm underline inline-block" to="/student/requests/new">Open the manual request form</Link>
  </section>;
}

function Evidence({ result }) {
  return <GlassCard><div className="space-y-3 text-sm break-words" role="status">
    {result.draft && <p>Draft prepared for review. No request has been submitted.</p>}
    {result.status && <p>{result.status.reference_code} · {result.status.status.replaceAll('_', ' ')}</p>}
    {result.mode && <p className="text-xs">{result.mode}</p>}
    {result.notice && <p>{result.notice}</p>}
    {result.answer && <p className="font-medium">{result.answer}</p>}
    {result.sources.map(source => <details key={source.id + '-' + source.part}>
      <summary className="cursor-pointer underline">Article {source.id} · {source.title}</summary>
      <p className="whitespace-pre-wrap mt-2">{source.excerpt}</p>
    </details>)}
  </div></GlassCard>;
}
