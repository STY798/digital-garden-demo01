import { type SyntheticEvent, useId, useState } from 'react';

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

interface ContactApiSuccess {
  ok: true;
  mode: 'd1' | 'fallback';
  message: string;
}

interface ContactApiError {
  ok: false;
  error: string;
}

type ContactApiResponse = ContactApiSuccess | ContactApiError;

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_MESSAGE_LENGTH = 2000;

function isContactResponse(data: unknown): data is ContactApiResponse {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  if (candidate.ok === true) {
    return (
      typeof candidate.message === 'string' &&
      (candidate.mode === 'd1' || candidate.mode === 'fallback')
    );
  }
  if (candidate.ok === false) {
    return typeof candidate.error === 'string';
  }
  return false;
}

export default function ContactForm() {
  const formId = useId();
  const nameId = `${formId}-name`;
  const emailId = `${formId}-email`;
  const messageId = `${formId}-message`;
  const websiteId = `${formId}-website`;
  const nameErrorId = `${formId}-name-error`;
  const emailErrorId = `${formId}-email-error`;
  const messageErrorId = `${formId}-message-error`;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [responseMode, setResponseMode] = useState<'d1' | 'fallback' | null>(null);

  function validateInputs(nextName: string, nextEmail: string, nextMessage: string): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedName = nextName.trim();
    const trimmedEmail = nextEmail.trim();
    const trimmedMessage = nextMessage.trim();

    if (trimmedName.length < 1 || trimmedName.length > 80) {
      errors.name = '请填写你的称呼（1 至 80 个字符）。';
    }
    if (!EMAIL_PATTERN.test(trimmedEmail) || trimmedEmail.length > 120) {
      errors.email = '请填写有效的联系邮箱地址。';
    }
    if (trimmedMessage.length < 5 || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      errors.message = `留言内容请控制在 5 至 ${MAX_MESSAGE_LENGTH} 个字符之间。`;
    }
    return errors;
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'submitting') return;

    const errors = validateInputs(name, email, message);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStatus('error');
      setResponseMode(null);
      setStatusMessage('请先修正表单中的标红提示项，再重新提交。');
      return;
    }

    setStatus('submitting');
    setStatusMessage('');
    setResponseMode(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          website,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const raw: unknown = await response.json();
        if (isContactResponse(raw)) {
          if (raw.ok) {
            setStatus('success');
            setResponseMode(raw.mode);
            setStatusMessage(raw.message);
            setName('');
            setEmail('');
            setMessage('');
            setWebsite('');
            setFieldErrors({});
            return;
          }

          setStatus('error');
          setStatusMessage(raw.error);
          return;
        }
      }

      if (response.status === 404 || response.status === 405) {
        setStatus('success');
        setResponseMode('fallback');
        setStatusMessage(
          '当前为本地静态预览模式（未挂载 Cloudflare Pages Functions）：表单校验已通过。部署到 Cloudflare Pages 并绑定 D1 后，留言将自动持久化写入。'
        );
        setName('');
        setEmail('');
        setMessage('');
        setWebsite('');
        setFieldErrors({});
        return;
      }

      setStatus('error');
      setStatusMessage('留言发送暂时遇到异常，请稍后重试，或直接通过右侧邮箱联系我。');
    } catch {
      setStatus('error');
      setStatusMessage('网络连接中断，未能提交留言。你可以稍后重试或直接发送邮件。');
    }
  }

  return (
    <form className="contact-form stack-md" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <div className="contact-form__row">
        <div className="form-field">
          <label className="form-label" htmlFor={nameId}>
            你的称呼 <span className="contact-form__req" aria-hidden="true">*</span>
          </label>
          <input
            id={nameId}
            name="name"
            type="text"
            className="form-input"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) {
                setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }
            }}
            placeholder="例如：林知行 / Alex"
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? nameErrorId : undefined}
          />
          {fieldErrors.name && (
            <p id={nameErrorId} className="contact-form__field-error">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor={emailId}>
            联系邮箱 <span className="contact-form__req" aria-hidden="true">*</span>
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={120}
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? emailErrorId : undefined}
          />
          {fieldErrors.email && (
            <p id={emailErrorId} className="contact-form__field-error">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      {/* Visually hidden honeypot field to silently trap automated bots */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
        }}
      >
        <label htmlFor={websiteId}>个人网站（留空）</label>
        <input
          id={websiteId}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="form-field">
        <div className="contact-form__label-row">
          <label className="form-label" htmlFor={messageId}>
            留言内容 <span className="contact-form__req" aria-hidden="true">*</span>
          </label>
          <span className="contact-form__counter" aria-live="off">
            {message.trim().length} / {MAX_MESSAGE_LENGTH}
          </span>
        </div>
        <textarea
          id={messageId}
          name="message"
          className="form-textarea"
          rows={6}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (fieldErrors.message) {
              setFieldErrors((prev) => ({ ...prev, message: undefined }));
            }
          }}
          placeholder="想探讨技术架构、开源项目、文章勘误，或打个招呼，都可以直接写在这里…"
          maxLength={MAX_MESSAGE_LENGTH}
          required
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? messageErrorId : undefined}
        />
        {fieldErrors.message && (
          <p id={messageErrorId} className="contact-form__field-error">
            {fieldErrors.message}
          </p>
        )}
      </div>

      <div className="contact-form__actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={status === 'submitting'}
        >
          {status === 'submitting' ? '正在投递至边缘节点…' : '发送留言'}
        </button>
        <span className="contact-form__hint">
          无第三方追踪 · 蜜罐反垃圾 · 仅用于回复沟通
        </span>
      </div>

      {statusMessage && (
        <div
          className={`form-status contact-form__status contact-form__status--${status}`}
          data-tone={status === 'error' ? 'error' : status === 'success' ? 'success' : undefined}
          role={status === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {responseMode && (
            <span className="badge contact-form__mode-badge">
              {responseMode === 'd1' ? 'Cloudflare D1 已入库' : '本地预览模式'}
            </span>
          )}
          <p className="contact-form__status-text">{statusMessage}</p>
        </div>
      )}
    </form>
  );
}
