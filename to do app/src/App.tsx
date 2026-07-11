import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  CheckCircle2,
  Trash2,
  Edit3,
  Plus,
  Search,
  Calendar,
  AlertCircle,
  Tag,
  Download,
  Upload,
  Folder,
  FolderPlus,
  Undo2,
  CheckSquare,
  X,
  Clock,
  Sparkles,
  ListTodo
} from 'lucide-react';
import './App.css';

interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

interface Todo {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  category: string;
  dueDate: string;
  subtasks: SubTask[];
  createdAt: number;
}

const DEFAULT_CATEGORIES = ['Inbox', 'Work', 'Personal', 'Shopping', 'Fitness'];

function App() {
  // State
  const [todos, setTodos] = useState<Todo[]>(() => {
    const saved = localStorage.getItem('zenlist_todos');
    return saved ? JSON.parse(saved) : [];
  });

  const [categories, setCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem('zenlist_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'creation'>('creation');

  // New task form state
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newCategory, setNewCategory] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  // Editing state
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPriority, setEditPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [editCategory, setEditCategory] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [newSubtaskText, setNewSubtaskText] = useState('');

  // Add Category modal state
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Undo delete mechanism
  const [deletedTodo, setDeletedTodo] = useState<Todo | null>(null);
  const [showUndoToast, setShowUndoToast] = useState(false);
  const undoTimeoutRef = useRef<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('zenlist_todos', JSON.stringify(todos));
  }, [todos]);

  useEffect(() => {
    localStorage.setItem('zenlist_categories', JSON.stringify(categories));
  }, [categories]);

  // Check if task is overdue
  const isTodoOverdue = (todo: Todo) => {
    if (todo.completed || !todo.dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(todo.dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  // Add task handler
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const resolvedCategory = newCategory || (activeCategory !== 'All' ? activeCategory : (categories[0] || 'Inbox'));

    const newTodo: Todo = {
      id: crypto.randomUUID(),
      title: newTitle.trim(),
      description: '',
      completed: false,
      priority: newPriority,
      category: resolvedCategory,
      dueDate: newDueDate,
      subtasks: [],
      createdAt: Date.now(),
    };

    setTodos((prev) => [newTodo, ...prev]);
    setNewTitle('');
    setNewDueDate('');
    setNewPriority('medium');
    setNewCategory('');
  };

  // Toggle todo completion
  const handleToggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  // Delete todo handler
  const handleDeleteTodo = (todoToDelete: Todo) => {
    // Clear previous undo state
    if (undoTimeoutRef.current) {
      window.clearTimeout(undoTimeoutRef.current);
    }

    setDeletedTodo(todoToDelete);
    setShowUndoToast(true);

    // Filter out the deleted todo
    setTodos((prev) => prev.filter((t) => t.id !== todoToDelete.id));

    // Close editing view if editing the deleted task
    if (editingTodo && editingTodo.id === todoToDelete.id) {
      setEditingTodo(null);
    }

    // Set a timeout to dismiss the toast
    undoTimeoutRef.current = window.setTimeout(() => {
      setShowUndoToast(false);
      setDeletedTodo(null);
    }, 6000);
  };

  // Undo delete handler
  const handleUndoDelete = () => {
    if (deletedTodo) {
      setTodos((prev) => [deletedTodo, ...prev]);
      setDeletedTodo(null);
      setShowUndoToast(false);
      if (undoTimeoutRef.current) {
        window.clearTimeout(undoTimeoutRef.current);
      }
    }
  };

  // Open edit drawer
  const handleOpenEditDrawer = (todo: Todo) => {
    setEditingTodo(todo);
    setEditTitle(todo.title);
    setEditDescription(todo.description);
    setEditPriority(todo.priority);
    setEditCategory(todo.category);
    setEditDueDate(todo.dueDate);
    setNewSubtaskText('');
  };

  // Save edited todo
  const handleSaveEdit = () => {
    if (!editingTodo || !editTitle.trim()) return;

    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === editingTodo.id
          ? {
              ...todo,
              title: editTitle.trim(),
              description: editDescription.trim(),
              priority: editPriority,
              category: editCategory,
              dueDate: editDueDate,
            }
          : todo
      )
    );

    setEditingTodo(null);
  };

  // Subtask actions inside drawer
  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTodo || !newSubtaskText.trim()) return;

    const newSub: SubTask = {
      id: crypto.randomUUID(),
      text: newSubtaskText.trim(),
      completed: false,
    };

    const updatedSubtasks = [...editingTodo.subtasks, newSub];

    // Update editing state and global list
    setEditingTodo({ ...editingTodo, subtasks: updatedSubtasks });
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === editingTodo.id ? { ...todo, subtasks: updatedSubtasks } : todo
      )
    );

    setNewSubtaskText('');
  };

  const handleToggleSubtask = (subtaskId: string) => {
    if (!editingTodo) return;

    const updatedSubtasks = editingTodo.subtasks.map((sub) =>
      sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub
    );

    setEditingTodo({ ...editingTodo, subtasks: updatedSubtasks });
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === editingTodo.id ? { ...todo, subtasks: updatedSubtasks } : todo
      )
    );
  };

  const handleDeleteSubtask = (subtaskId: string) => {
    if (!editingTodo) return;

    const updatedSubtasks = editingTodo.subtasks.filter((sub) => sub.id !== subtaskId);

    setEditingTodo({ ...editingTodo, subtasks: updatedSubtasks });
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === editingTodo.id ? { ...todo, subtasks: updatedSubtasks } : todo
      )
    );
  };

  // Category modal actions
  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    // Avoid duplicates (case-insensitive)
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      alert('This category already exists.');
      return;
    }

    setCategories((prev) => [...prev, trimmed]);
    setNewCategoryName('');
    setShowAddCategoryModal(false);
  };

  // Delete category handler
  const handleDeleteCategory = (categoryName: string) => {
    if (DEFAULT_CATEGORIES.includes(categoryName)) {
      alert(`Cannot delete default category "${categoryName}"`);
      return;
    }

    if (
      confirm(
        `Are you sure you want to delete "${categoryName}"? Tasks under this category will be moved to "Inbox".`
      )
    ) {
      setCategories((prev) => prev.filter((c) => c !== categoryName));
      setTodos((prev) =>
        prev.map((t) => (t.category === categoryName ? { ...t, category: 'Inbox' } : t))
      );
      if (activeCategory === categoryName) {
        setActiveCategory('All');
      }
    }
  };

  // Clear all completed tasks
  const handleClearCompleted = () => {
    const completedCount = todos.filter((t) => t.completed).length;
    if (completedCount === 0) return;

    if (confirm(`Are you sure you want to delete all ${completedCount} completed tasks?`)) {
      setTodos((prev) => prev.filter((t) => !t.completed));
    }
  };

  // Backup Import/Export
  const handleExportData = () => {
    const data = JSON.stringify({ todos, categories }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zenlist_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported.todos) && Array.isArray(imported.categories)) {
          if (
            confirm(
              'Importing will replace your current tasks and categories. Do you want to continue?'
            )
          ) {
            setTodos(imported.todos);
            setCategories(imported.categories);
            alert('ZenList restored successfully!');
          }
        } else {
          alert('Invalid backup file structure.');
        }
      } catch {
        alert('Failed to parse file as JSON.');
      }
    };
    reader.readAsText(file);
    // Reset file input value
    e.target.value = '';
  };

  // Memoized stats
  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const active = total - completed;
    const overdue = todos.filter(isTodoOverdue).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, active, overdue, percent };
  }, [todos]);

  // Category task count mapper
  const getCategoryStats = useMemo(() => {
    const counts: Record<string, { total: number; active: number }> = {};
    
    // Initialize counts
    categories.forEach((cat) => {
      counts[cat] = { total: 0, active: 0 };
    });
    
    todos.forEach((todo) => {
      if (counts[todo.category]) {
        counts[todo.category].total += 1;
        if (!todo.completed) {
          counts[todo.category].active += 1;
        }
      }
    });

    return counts;
  }, [todos, categories]);

  // Memoized sorted and filtered list
  const filteredAndSortedTodos = useMemo(() => {
    let result = [...todos];

    // Filter by Category
    if (activeCategory !== 'All') {
      result = result.filter((todo) => todo.category === activeCategory);
    }

    // Filter by Status
    if (filterStatus === 'active') {
      result = result.filter((todo) => !todo.completed);
    } else if (filterStatus === 'completed') {
      result = result.filter((todo) => todo.completed);
    }

    // Filter by Priority
    if (filterPriority !== 'all') {
      result = result.filter((todo) => todo.priority === filterPriority);
    }

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (todo) =>
          todo.title.toLowerCase().includes(q) ||
          todo.description.toLowerCase().includes(q)
      );
    }

    // Sort todos
    result.sort((a, b) => {
      if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'priority') {
        const priorityWeight = { high: 3, medium: 2, low: 1 };
        return priorityWeight[b.priority] - priorityWeight[a.priority];
      }
      // creation: newest first
      return b.createdAt - a.createdAt;
    });

    return result;
  }, [todos, activeCategory, filterStatus, filterPriority, searchQuery, sortBy]);

  return (
    <div className="app-container">
      {/* Sidebar Panel */}
      <aside className="sidebar">
        <div className="brand">
          <ListTodo size={28} />
          <span>ZenList</span>
        </div>

        {/* Categories Section */}
        <div className="sidebar-section">
          <h2 className="sidebar-title">Categories</h2>
          <div className="category-list">
            <button
              onClick={() => setActiveCategory('All')}
              className={`category-item ${activeCategory === 'All' ? 'active' : ''}`}
            >
              <div className="category-item-left">
                <Folder size={18} />
                <span>All Tasks</span>
              </div>
              <span className="category-count">{todos.length}</span>
            </button>

            {categories.map((cat) => (
              <div key={cat} style={{ display: 'flex', alignItems: 'center' }}>
                <button
                  onClick={() => setActiveCategory(cat)}
                  className={`category-item ${activeCategory === cat ? 'active' : ''}`}
                  style={{ flex: 1 }}
                >
                  <div className="category-item-left">
                    <Folder size={18} />
                    <span>{cat}</span>
                  </div>
                  <span className="category-count">
                    {getCategoryStats[cat]?.active || 0}
                  </span>
                </button>
                {!DEFAULT_CATEGORIES.includes(cat) && (
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="action-btn delete-btn"
                    title="Delete Category"
                    style={{ padding: '0.4rem', marginLeft: '0.2rem' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => setShowAddCategoryModal(true)}
          className="add-category-btn"
        >
          <FolderPlus size={18} />
          <span>New Category</span>
        </button>
      </aside>

      {/* Main Panel Content */}
      <main className="main-content">
        <header className="header-row">
          <div className="welcome-section">
            <h1>Hello, User</h1>
            <p>Welcome back! You have {stats.active} tasks remaining today.</p>
          </div>

          <div className="actions-group">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportData}
              accept=".json"
              style={{ display: 'none' }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary"
              title="Import Data Backup"
            >
              <Upload size={16} />
              <span>Import</span>
            </button>
            <button
              onClick={handleExportData}
              className="btn btn-secondary"
              title="Export Data Backup"
            >
              <Download size={16} />
              <span>Export</span>
            </button>
            <button
              onClick={handleClearCompleted}
              className="btn btn-danger"
              disabled={stats.completed === 0}
              title="Remove All Checked Tasks"
            >
              <Trash2 size={16} />
              <span>Clear Completed</span>
            </button>
          </div>
        </header>

        {/* Dashboard Progress Tracker */}
        <div className="progress-banner">
          <div className="progress-header">
            <span>Overall Completion Progress</span>
            <span>{stats.percent}% Done</span>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill"
              style={{ width: `${stats.percent}%` }}
            ></div>
          </div>
        </div>

        {/* Overview Stats Cards Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-info">
              <span className="stat-value">{stats.total}</span>
              <span className="stat-label">Total Tasks</span>
            </div>
            <div className="stat-icon-box">
              <ListTodo size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-info">
              <span className="stat-value">{stats.active}</span>
              <span className="stat-label">Active Tasks</span>
            </div>
            <div className="stat-icon-box warning">
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-info">
              <span className="stat-value">{stats.completed}</span>
              <span className="stat-label">Completed</span>
            </div>
            <div className="stat-icon-box success">
              <CheckCircle2 size={20} />
            </div>
          </div>
          {stats.overdue > 0 && (
            <div className="stat-card" style={{ borderColor: 'var(--danger)' }}>
              <div className="stat-info">
                <span className="stat-value" style={{ color: 'var(--danger)' }}>
                  {stats.overdue}
                </span>
                <span className="stat-label">Overdue Tasks</span>
              </div>
              <div className="stat-icon-box" style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-light)' }}>
                <AlertCircle size={20} />
              </div>
            </div>
          )}
        </div>

        {/* Primary Workspace Card */}
        <div className="workspace-card">
          {/* Quick-add task bar */}
          <div className="add-task-bar">
            <form onSubmit={handleAddTodo} className="add-task-form">
              <div className="input-row">
                <input
                  type="text"
                  placeholder="Add a new task in ZenList..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="task-input"
                  required
                />
              </div>

              <div className="controls-row">
                <div className="control-selectors">
                  {/* Category select */}
                  <select
                    value={newCategory || (activeCategory !== 'All' ? activeCategory : (categories[0] || 'Inbox'))}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="select-control"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  {/* Priority Select */}
                  <select
                    value={newPriority}
                    onChange={(e) =>
                      setNewPriority(e.target.value as 'low' | 'medium' | 'high')
                    }
                    className="select-control"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>

                  {/* Date picker */}
                  <div className="date-picker-wrapper">
                    <Calendar size={14} />
                    <input
                      type="date"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
                  <span>Add Task</span>
                </button>
              </div>
            </form>
          </div>

          {/* Filtering and Search controls */}
          <div className="filter-bar">
            <div className="search-box">
              <Search className="search-icon" size={16} />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
            </div>

            <div className="filter-dropdowns">
              {/* Status filter */}
              <select
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as 'all' | 'active' | 'completed')
                }
                className="select-filter"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="completed">Completed Only</option>
              </select>

              {/* Priority filter */}
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="select-filter"
              >
                <option value="all">All Priorities</option>
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>

              {/* Sorting */}
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'dueDate' | 'priority' | 'creation')
                }
                className="select-filter"
              >
                <option value="creation">Sort: Added Date</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
              </select>
            </div>
          </div>

          {/* Todos List Area */}
          <ul className="todo-list">
            {filteredAndSortedTodos.length === 0 ? (
              <div className="empty-state">
                <Sparkles className="empty-state-icon" />
                <h3 className="empty-state-title">All clear!</h3>
                <p className="empty-state-desc">
                  {searchQuery || filterPriority !== 'all' || filterStatus !== 'all'
                    ? 'No tasks match your filter criteria.'
                    : 'You have no tasks here. Add one above to get started.'}
                </p>
              </div>
            ) : (
              filteredAndSortedTodos.map((todo) => {
                const isOverdueTask = isTodoOverdue(todo);
                const subtaskCount = todo.subtasks.length;
                const completedSubtasks = todo.subtasks.filter(s => s.completed).length;

                return (
                  <div
                    key={todo.id}
                    className={`todo-item-wrapper ${todo.completed ? 'completed' : ''}`}
                  >
                    <li className="todo-item">
                      <label className="checkbox-container">
                        <input
                          type="checkbox"
                          checked={todo.completed}
                          onChange={() => handleToggleTodo(todo.id)}
                        />
                        <span className="checkmark"></span>
                      </label>

                      <div className="todo-details-main">
                        <div className="todo-title-row">
                          <span className="todo-title">{todo.title}</span>
                          
                          {/* Priority badge */}
                          <span className={`badge badge-priority-${todo.priority}`}>
                            {todo.priority}
                          </span>

                          {/* Category badge */}
                          <span className="badge badge-category">
                            <Tag size={10} />
                            {todo.category}
                          </span>
                        </div>

                        {todo.description && (
                          <p className="todo-description">{todo.description}</p>
                        )}

                        <div className="todo-meta-row">
                          {/* Due Date badge */}
                          {todo.dueDate && (
                            <span
                              className={`badge badge-date ${
                                isOverdueTask ? 'overdue' : ''
                              }`}
                            >
                              <Calendar size={10} />
                              <span>
                                {todo.dueDate}
                                {isOverdueTask && ' (Overdue)'}
                              </span>
                            </span>
                          )}

                          {/* Subtask count */}
                          {subtaskCount > 0 && (
                            <span className="subtask-progress-indicator">
                              <CheckSquare size={10} />
                              <span>
                                {completedSubtasks}/{subtaskCount} Subtasks
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="todo-actions">
                        <button
                          onClick={() => handleOpenEditDrawer(todo)}
                          className="action-btn edit-btn"
                          title="Edit Task / Subtasks"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteTodo(todo)}
                          className="action-btn delete-btn"
                          title="Delete Task"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </li>

                    {/* Compact Subtasks view on main screen if subtasks exist */}
                    {subtaskCount > 0 && (
                      <div className="subtasks-wrapper">
                        <h4 className="subtasks-header">Subtasks Checklist</h4>
                        <ul className="subtasks-list">
                          {todo.subtasks.map((sub) => (
                            <li
                              key={sub.id}
                              className={`subtask-item ${
                                sub.completed ? 'completed' : ''
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() => {
                                  // Find todo and toggle this subtask directly
                                  setTodos((prev) =>
                                    prev.map((t) => {
                                      if (t.id === todo.id) {
                                        return {
                                          ...t,
                                          subtasks: t.subtasks.map((s) =>
                                            s.id === sub.id
                                              ? { ...s, completed: !s.completed }
                                              : s
                                          ),
                                        };
                                      }
                                      return t;
                                    })
                                  );
                                }}
                                className="subtask-checkbox"
                              />
                              <span>{sub.text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </ul>
        </div>
      </main>

      {/* Edit Drawer Panel */}
      {editingTodo && (
        <div className="drawer-backdrop" onClick={handleSaveEdit}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <header className="drawer-header">
              <span className="drawer-title">Edit Task Details</span>
              <button onClick={handleSaveEdit} className="btn-icon-only">
                <X size={18} />
              </button>
            </header>

            <div className="drawer-body">
              <div className="form-group">
                <label>Task Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="form-input"
                  placeholder="Task Title"
                />
              </div>

              <div className="form-group">
                <label>Description / Notes</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="form-input form-textarea"
                  placeholder="Add detailed task notes here..."
                ></textarea>
              </div>

              <div className="form-group">
                <label>Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="form-input"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Priority</label>
                <select
                  value={editPriority}
                  onChange={(e) =>
                    setEditPriority(e.target.value as 'low' | 'medium' | 'high')
                  }
                  className="form-input"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              <div className="form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="form-input"
                />
              </div>

              {/* Subtasks checklist inside drawer */}
              <div className="drawer-subtasks-section">
                <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                  Subtasks Checklist
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {editingTodo.subtasks.map((sub) => (
                    <div key={sub.id} className="drawer-subtask-item">
                      <div className="drawer-subtask-left">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => handleToggleSubtask(sub.id)}
                          className="subtask-checkbox"
                        />
                        <span style={{ textDecoration: sub.completed ? 'line-through' : 'none' }}>
                          {sub.text}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteSubtask(sub.id)}
                        className="subtask-delete-btn"
                        title="Delete Subtask"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddSubtask} className="add-subtask-form">
                  <input
                    type="text"
                    placeholder="Add a subtask..."
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    className="add-subtask-input"
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>
                    <Plus size={16} />
                  </button>
                </form>
              </div>
            </div>

            <footer className="drawer-footer">
              <button onClick={handleSaveEdit} className="btn btn-primary">
                <span>Save & Close</span>
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showAddCategoryModal && (
        <div className="modal-backdrop" onClick={() => setShowAddCategoryModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <header className="modal-header">
              <span style={{ fontWeight: 700 }}>Add Category</span>
              <button
                onClick={() => setShowAddCategoryModal(false)}
                className="btn-icon-only"
                style={{ padding: '0.25rem' }}
              >
                <X size={16} />
              </button>
            </header>

            <div className="modal-body">
              <div className="form-group">
                <label>Category Name</label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Work, Shopping, Fitness"
                  className="form-input"
                  required
                />
              </div>
            </div>

            <footer className="modal-footer">
              <button
                onClick={() => setShowAddCategoryModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button onClick={handleAddCategory} className="btn btn-primary">
                Create
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Undo mechanism toast notification */}
      {showUndoToast && deletedTodo && (
        <div className="undo-toast">
          <span>Task "{deletedTodo.title}" deleted.</span>
          <button onClick={handleUndoDelete} className="undo-btn">
            <Undo2 size={14} style={{ marginRight: '0.25rem', display: 'inline' }} />
            Undo
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
