import { useState, useContext, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ImagePlus, Eye, PencilLine, Sparkles, UploadCloud } from 'lucide-react';
import axios from 'axios';
import { createArticle, fetchArticleById, updateArticle, uploadArticleImage } from '../api/articles';
import { AuthContext } from '../context/AuthContext';
import './ArticleEditor.css';
import './ArticleEditor.css';

const ArticleEditor = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [titleError, setTitleError] = useState('');
  const [contentError, setContentError] = useState('');
  const [tagsError, setTagsError] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth?.loading && !auth?.user) {
      navigate('/login');
    }
  }, [auth?.user, auth?.loading, navigate]);

  useEffect(() => {
    const currentUser = auth?.user;
    if (!isEditing || !id || !currentUser) return;

    const loadArticle = async () => {
      setLoadingArticle(true);
      setFormError('');
      try {
        const article = await fetchArticleById(Number(id));
        const canEdit = currentUser.id === article.author.id || currentUser.role === 'ADMIN';
        if (!canEdit) {
          setFormError('You are not allowed to edit this article.');
          return;
        }
        setTitle(article.title);
        setContent(article.content);
        setTags(article.tags ?? '');
      } catch (error) {
        console.error('Error loading article:', error);
        setFormError('Failed to load article.');
      } finally {
        setLoadingArticle(false);
      }
    };

    loadArticle();
  }, [auth?.user, id, isEditing]);

  const validate = (): boolean => {
    let valid = true;
    setFormError('');
    setFormSuccess('');

    if (title.trim().length < 10) {
      setTitleError('Title must be at least 10 characters');
      valid = false;
    } else if (title.trim().length > 200) {
      setTitleError('Title must be at most 200 characters');
      valid = false;
    } else {
      setTitleError('');
    }

    if (content.trim().length < 100) {
      setContentError('Content must be at least 100 characters');
      valid = false;
    } else {
      setContentError('');
    }

    const tagList = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (tagList.length < 1) {
      setTagsError('Add at least 1 tag');
      valid = false;
    } else if (tagList.length > 10) {
      setTagsError('You can add at most 10 tags');
      valid = false;
    } else {
      setTagsError('');
    }

    return valid;
  };

  const insertMarkdownAtCursor = (snippet: string) => {
    const textarea = contentRef.current;
    if (!textarea) {
      setContent((prev) => `${prev}${prev.trim() ? '\n\n' : ''}${snippet}`);
      return;
    }

    const start = textarea.selectionStart ?? content.length;
    const end = textarea.selectionEnd ?? content.length;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const needsLeadingBreak = before.length > 0 && !before.endsWith('\n') ? '\n\n' : '';
    const needsTrailingBreak = after.length > 0 && !after.startsWith('\n') ? '\n\n' : '';
    const nextContent = `${before}${needsLeadingBreak}${snippet}${needsTrailingBreak}${after}`;
    setContent(nextContent);

    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = (before + needsLeadingBreak + snippet).length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadMessage('');
    setFormError('');
    setUploadingImage(true);

    try {
      const uploaded = await uploadArticleImage(file);
      insertMarkdownAtCursor(uploaded.markdown);
      setUploadMessage('Image uploaded and Markdown inserted into your article.');
    } catch (error) {
      console.error('Error uploading image:', error);
      if (axios.isAxiosError(error)) {
        setFormError(typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Failed to upload image.');
      } else {
        setFormError('Failed to upload image.');
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
          .join(','),
      };

      const article = isEditing && id
        ? await updateArticle(Number(id), payload)
        : await createArticle(payload);

      setFormSuccess(isEditing ? 'Article updated successfully.' : 'Article published successfully.');
      navigate(`/articles/${article.id}`);
    } catch (error) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} article:`, error);
      if (axios.isAxiosError(error)) {
        setFormError(typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : `Failed to ${isEditing ? 'update' : 'publish'} article.`);
      } else {
        setFormError(`Failed to ${isEditing ? 'update' : 'publish'} article.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (auth?.loading) return null;

  if (loadingArticle) {
    return (
      <div className="article-detail-loading">
        <div className="loading-spinner" />
        <p>Loading article...</p>
      </div>
    );
  }

  return (
    <div className="page-shell article-editor-page">
      <Link to={isEditing && id ? `/articles/${id}` : '/articles'} className="article-back-link">
        Back
      </Link>

      <div className="page-header">
        <div className="page-header-copy">
          <p className="page-eyebrow">Article workspace</p>
          <h1 className="page-title">{isEditing ? 'Refine your article' : 'Write something worth saving'}</h1>
          <p className="page-subtitle">
            Draft in Markdown, upload diagrams or screenshots, and preview the final reading experience before publishing.
          </p>
        </div>
      </div>

      {formError && <div className="banner banner-error">{formError}</div>}
      {formSuccess && <div className="banner banner-success">{formSuccess}</div>}
      {uploadMessage && <div className="banner banner-success">{uploadMessage}</div>}

      <div className="article-editor-layout">
        <div className="glass-panel article-editor-form-card">
          <form onSubmit={handleSubmit} noValidate className="article-editor-form">
            <div className="form-group">
              <label htmlFor="article-title">Title</label>
              <input
                id="article-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Write a clear, searchable article title"
              />
              <small className="field-hint">Aim for a specific title that readers can find later.</small>
              {titleError && <p className="field-error">{titleError}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="article-tags">Tags</label>
              <input
                id="article-tags"
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. system-design, react, aws"
              />
              <small className="field-hint">Use comma-separated tags to help readers filter and discover the article.</small>
              {tagsError && <p className="field-error">{tagsError}</p>}
            </div>

            <div className="article-editor-toolbar section-card">
              <div className="article-editor-toolbar-copy">
                <div className="article-editor-toolbar-title">
                  <Sparkles size={16} />
                  <span>Markdown tools</span>
                </div>
                <p className="field-hint">Add images for architecture notes, screenshots, or whiteboard-style explanations.</p>
              </div>
              <label className={`btn btn-ghost article-upload-btn ${uploadingImage ? 'is-uploading' : ''}`}>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageUpload}
                  hidden
                  disabled={uploadingImage}
                />
                {uploadingImage ? <UploadCloud size={16} /> : <ImagePlus size={16} />}
                {uploadingImage ? 'Uploading image...' : 'Upload image'}
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="article-content">Content</label>
              <textarea
                id="article-content"
                ref={contentRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your article in Markdown. You can paste architecture notes, steps, snippets, and image links here."
                rows={18}
                className="article-editor-textarea"
              />
              <small className="field-hint">Markdown supported. Uploaded images will be inserted automatically as Markdown.</small>
              {contentError && <p className="field-error">{contentError}</p>}
            </div>

            <div className="article-editor-actions">
              <button type="submit" className="btn btn-primary" disabled={submitting || loadingArticle || uploadingImage}>
                <PencilLine size={16} />
                {submitting ? (isEditing ? 'Saving...' : 'Publishing...') : (isEditing ? 'Save Changes' : 'Publish Article')}
              </button>
              <Link to={isEditing && id ? `/articles/${id}` : '/articles'} className="btn btn-outline">
                Cancel
              </Link>
            </div>
          </form>
        </div>

        <div className="glass-panel article-editor-preview-card">
          <div className="article-editor-preview-header">
            <div>
              <p className="page-eyebrow article-editor-preview-eyebrow">Live preview</p>
              <h2 className="article-editor-preview-title"><Eye size={18} /> Preview</h2>
            </div>
            <p className="field-hint article-editor-preview-note">This is how the article will read once published.</p>
          </div>

          <div className="article-detail-header">
            {title.trim() ? <h3 className="article-detail-title article-editor-title-preview">{title}</h3> : <p className="page-subtitle">Add a title to preview your article.</p>}
            {tags.trim() && (
              <div className="article-detail-tags">
                {tags.split(',').map((tag) => tag.trim()).filter(Boolean).map((tag) => (
                  <span key={tag} className="tag tag-article">{tag}</span>
                ))}
              </div>
            )}
          </div>
          <div className="article-detail-content markdown-body article-editor-preview-content">
            {content.trim() ? <ReactMarkdown>{content}</ReactMarkdown> : <p className="page-subtitle">Your Markdown preview will appear here as you write.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleEditor;
