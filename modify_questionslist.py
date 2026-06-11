import re
import sys

with open('frontend/src/pages/QuestionsList.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Imports
content = content.replace(
    "import { AuthContext } from '../context/AuthContext';",
    "import { AuthContext } from '../context/AuthContext';\nimport ModerationModal from '../components/ModerationModal';"
)

# 2. State definition
state_code = """
  const [modModalOpen, setModModalOpen] = useState(false);
  const [modAction, setModAction] = useState<'delete_question' | 'edit_question' | null>(null);
  const [modQuestionId, setModQuestionId] = useState<number | null>(null);

  const [showEditQForm, setShowEditQForm] = useState(false);
  const [editingQId, setEditingQId] = useState<number | null>(null);
"""
content = content.replace(
    "const [newAnswerContent, setNewAnswerContent] = useState('');",
    state_code + "\n  const [newAnswerContent, setNewAnswerContent] = useState('');"
)

# 3. Functions
functions_code = """
  const canModifyQuestion = (authorId: number) => {
    if (!auth?.user) return false;
    return auth.user.id === authorId || ['ADMIN', 'EXPERT'].includes(auth.user.role);
  };

  const handleEditQuestionClick = (q: Question) => {
    setEditingQId(q.id);
    setNewQTitle(q.title);
    setNewQContent(q.content);
    setNewQCategory(q.role_category);
    setNewQLevel(q.level);
    setNewQTags(q.tags || '');
    setShowEditQForm(true);
  };

  const handleSaveQuestionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQId) return;
    const q = questions.find(x => x.id === editingQId);
    if (!q) return;

    if (q.author.id === auth?.user?.id) {
      await executeEditQuestion(editingQId, '');
    } else {
      setModAction('edit_question');
      setModQuestionId(editingQId);
      setModModalOpen(true);
    }
  };

  const executeEditQuestion = async (qId: number, reason: string) => {
    try {
      const response = await axios.put(`${API_URL}/questions/${qId}`, {
        title: newQTitle.trim(),
        content: newQContent.trim(),
        role_category: newQCategory,
        level: newQLevel,
        tags: newQTags.trim(),
        reason: reason || undefined
      });
      setQuestions(prev => prev.map(q => q.id === qId ? { ...q, ...response.data } : q));
      setShowEditQForm(false);
      setModModalOpen(false);
      setEditingQId(null);
    } catch (error) {
      console.error('Failed to edit question', error);
      setError('Failed to update question.');
    }
  };

  const handleDeleteQuestionClick = (e: React.MouseEvent, qId: number, authorId: number) => {
    e.stopPropagation();
    if (authorId === auth?.user?.id) {
      if (confirm('Are you sure you want to delete this question?')) {
        executeDeleteQuestion(qId, '');
      }
    } else {
      setModAction('delete_question');
      setModQuestionId(qId);
      setModModalOpen(true);
    }
  };

  const executeDeleteQuestion = async (qId: number, reason: string) => {
    try {
      await axios.delete(`${API_URL}/questions/${qId}`, {
        params: { reason: reason || undefined }
      });
      setQuestions(prev => prev.filter(q => q.id !== qId));
      setModModalOpen(false);
    } catch (error) {
      console.error('Failed to delete question', error);
      setError('Failed to delete question.');
    }
  };

  const handleModConfirm = (reason: string) => {
    if (!modQuestionId) return;
    if (modAction === 'edit_question') {
      executeEditQuestion(modQuestionId, reason);
    } else if (modAction === 'delete_question') {
      executeDeleteQuestion(modQuestionId, reason);
    }
  };
"""
content = content.replace(
    "const handleCreateQuestion = async (e: React.FormEvent) => {",
    functions_code + "\n  const handleCreateQuestion = async (e: React.FormEvent) => {"
)

# 4. Add UI for Modals
modals_code = """
      {showEditQForm && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h3>Edit Question</h3>
              <button className="btn-icon" onClick={() => { setShowEditQForm(false); setEditingQId(null); }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveQuestionEdit} className="ask-form">
              <div className="form-group">
                <label>Title</label>
                <input required type="text" value={newQTitle} onChange={(e) => setNewQTitle(e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select value={newQCategory} onChange={(e) => setNewQCategory(e.target.value)}>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Level</label>
                  <select value={newQLevel} onChange={(e) => setNewQLevel(e.target.value)}>
                    {LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Tags (Comma separated, optional)</label>
                <input type="text" value={newQTags} onChange={(e) => setNewQTags(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Content (Markdown supported)</label>
                <textarea required value={newQContent} onChange={(e) => setNewQContent(e.target.value)} className="answer-textarea"></textarea>
              </div>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      <ModerationModal
        isOpen={modModalOpen}
        title={modAction === 'delete_question' ? 'Delete Question' : 'Edit Question'}
        actionText={modAction === 'delete_question' ? 'Delete' : 'Save'}
        onConfirm={handleModConfirm}
        onCancel={() => setModModalOpen(false)}
      />
"""
content = content.replace(
    "      <div className=\"questions-layout\">",
    modals_code + "\n      <div className=\"questions-layout\">"
)

# 5. Add UI Buttons to Question Card
buttons_code = """
                    <div className="question-card-stats">
                      {canModifyQuestion(q.author.id) && (
                        <>
                          <button className="stat btn-icon" onClick={(e) => { e.stopPropagation(); handleEditQuestionClick(q); }}>
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button className="stat btn-icon text-red" onClick={(e) => handleDeleteQuestionClick(e, q.id, q.author.id)}>
                            <Trash2 size={12} /> Xóa
                          </button>
                        </>
                      )}
                      <span className="stat">
                        <MessageSquare size={14} /> {q.answers_count}
                      </span>
"""
content = content.replace(
    """                    <div className="question-card-stats">
                      <span className="stat">
                        <MessageSquare size={14} /> {q.answers_count}
                      </span>""",
    buttons_code
)

with open('frontend/src/pages/QuestionsList.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done replacing.")
