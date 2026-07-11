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
  ListTodo,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX
} from 'lucide-react';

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

const WALLPAPER_PRESETS = [
  { id: 'wp-glassy-aurora', name: 'Glassy Aurora', class: 'wp-glassy-aurora', color: 'from-teal-400 to-indigo-500' },
  { id: 'wp-sunset-glow', name: 'Sunset Glow', class: 'wp-sunset-glow', color: 'from-pink-500 via-purple-500 to-orange-400' },
  { id: 'wp-midnight-cosmic', name: 'Midnight Cosmic', class: 'wp-midnight-cosmic', color: 'from-violet-600 via-indigo-700 to-blue-800' },
  { id: 'wp-mystic-forest', name: 'Mystic Forest', class: 'wp-mystic-forest', color: 'from-emerald-500 to-lime-600' },
  { id: 'wp-minimal-dark', name: 'Minimal Dark', class: 'wp-minimal-dark', color: 'from-slate-800 to-slate-950' },
];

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

  // Customization state
  const [wallpaper, setWallpaper] = useState<string>(() => {
    return localStorage.getItem('zenlist_wallpaper') || 'wp-glassy-aurora';
  });

  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem('zenlist_muted') === 'true';
  });

  // Focus Timer (Pomodoro) state
  const [timerSeconds, setTimerSeconds] = useState<number>(25 * 60);
  const [timerIsRunning, setTimerIsRunning] = useState<boolean>(false);
  const [timerMode, setTimerMode] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');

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

  useEffect(() => {
    localStorage.setItem('zenlist_wallpaper', wallpaper);
  }, [wallpaper]);

  useEffect(() => {
    localStorage.setItem('zenlist_muted', String(isMuted));
  }, [isMuted]);

  // Synthesized Web Audio API sound generator
  const playSound = (type: 'complete' | 'add' | 'delete' | 'timerEnd' | 'click') => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      switch (type) {
        case 'complete': {
          // Sweet rising chime (C5 to G5 to C6)
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gainNode = ctx.createGain();
          
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
          osc1.frequency.setValueAtTime(783.99, ctx.currentTime + 0.08); // G5
          
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.16); // C6
          
          gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
          
          osc1.connect(gainNode);
          osc2.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          osc1.start();
          osc2.start(ctx.currentTime + 0.08);
          osc1.stop(ctx.currentTime + 0.4);
          osc2.stop(ctx.currentTime + 0.4);
          break;
        }
        case 'add': {
          // Soft sweeping pop up
          const osc = ctx.createOscillator();
          const gainNode = ctx.createGain();
          
          osc.type = 'sine';
          osc.frequency.setValueAtTime(250, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(550, ctx.currentTime + 0.12);
          
          gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
          
          osc.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
          break;
        }
        case 'delete': {
          // Warm sliding tone downwards
          const osc = ctx.createOscillator();
          const gainNode = ctx.createGain();
          
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(380, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.22);
          
          gainNode.gain.setValueAtTime(0.06, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
          
          osc.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          osc.start();
          osc.stop(ctx.currentTime + 0.25);
          break;
        }
        case 'timerEnd': {
          // Major chord chime (C4 + E4 + G4 + C5)
          const notes = [261.63, 329.63, 392.00, 523.25];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.04);
            
            gain.gain.setValueAtTime(0, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + idx * 0.04 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0 + idx * 0.04);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start();
            osc.stop(ctx.currentTime + 1.0 + idx * 0.04);
          });
          break;
        }
        case 'click': {
          // Fast click/tap sound
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(900, ctx.currentTime);
          gain.gain.setValueAtTime(0.04, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.04);
          break;
        }
      }
    } catch (e) {
      console.warn('AudioContext not allowed or not supported yet:', e);
    }
  };

  // Pomodoro Focus Timer Core Logic
  useEffect(() => {
    let timerInterval: any = null;
    if (timerIsRunning) {
      timerInterval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerInterval);
            playSound('timerEnd');
            setTimerIsRunning(false);
            
            // Switch modes automatically
            if (timerMode === 'focus') {
              alert('Focus Session Finished! Time for a short break.');
              setTimerMode('shortBreak');
              return 5 * 60;
            } else {
              alert('Break Finished! Ready to focus again?');
              setTimerMode('focus');
              return 25 * 60;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerInterval);
    }
    return () => clearInterval(timerInterval);
  }, [timerIsRunning, timerMode]);

  const handleTimerModeChange = (mode: 'focus' | 'shortBreak' | 'longBreak') => {
    playSound('click');
    setTimerMode(mode);
    setTimerIsRunning(false);
    if (mode === 'focus') setTimerSeconds(25 * 60);
    else if (mode === 'shortBreak') setTimerSeconds(5 * 60);
    else if (mode === 'longBreak') setTimerSeconds(15 * 60);
  };

  const toggleTimer = () => {
    playSound('click');
    setTimerIsRunning(!timerIsRunning);
  };

  const resetTimer = () => {
    playSound('click');
    setTimerIsRunning(false);
    if (timerMode === 'focus') setTimerSeconds(25 * 60);
    else if (timerMode === 'shortBreak') setTimerSeconds(5 * 60);
    else if (timerMode === 'longBreak') setTimerSeconds(15 * 60);
  };

  const formatTimerTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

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
    playSound('add');
    setNewTitle('');
    setNewDueDate('');
    setNewPriority('medium');
    setNewCategory('');
  };

  // Toggle todo completion
  const handleToggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((todo) => {
        if (todo.id === id) {
          const nextCompleted = !todo.completed;
          playSound(nextCompleted ? 'complete' : 'click');
          return { ...todo, completed: nextCompleted };
        }
        return todo;
      })
    );
  };

  // Delete todo handler
  const handleDeleteTodo = (todoToDelete: Todo) => {
    if (undoTimeoutRef.current) {
      window.clearTimeout(undoTimeoutRef.current);
    }

    setDeletedTodo(todoToDelete);
    setShowUndoToast(true);
    playSound('delete');

    setTodos((prev) => prev.filter((t) => t.id !== todoToDelete.id));

    if (editingTodo && editingTodo.id === todoToDelete.id) {
      setEditingTodo(null);
    }

    undoTimeoutRef.current = window.setTimeout(() => {
      setShowUndoToast(false);
      setDeletedTodo(null);
    }, 6000);
  };

  // Undo delete handler
  const handleUndoDelete = () => {
    if (deletedTodo) {
      setTodos((prev) => [deletedTodo, ...prev]);
      playSound('add');
      setDeletedTodo(null);
      setShowUndoToast(false);
      if (undoTimeoutRef.current) {
        window.clearTimeout(undoTimeoutRef.current);
      }
    }
  };

  // Open edit drawer
  const handleOpenEditDrawer = (todo: Todo) => {
    playSound('click');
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
    playSound('click');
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

    setEditingTodo({ ...editingTodo, subtasks: updatedSubtasks });
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === editingTodo.id ? { ...todo, subtasks: updatedSubtasks } : todo
      )
    );
    playSound('add');
    setNewSubtaskText('');
  };

  const handleToggleSubtask = (subtaskId: string) => {
    if (!editingTodo) return;

    const updatedSubtasks = editingTodo.subtasks.map((sub) => {
      if (sub.id === subtaskId) {
        const nextCompleted = !sub.completed;
        playSound(nextCompleted ? 'complete' : 'click');
        return { ...sub, completed: nextCompleted };
      }
      return sub;
    });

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
    playSound('delete');
  };

  // Category modal actions
  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      alert('This category already exists.');
      return;
    }

    setCategories((prev) => [...prev, trimmed]);
    playSound('add');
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
      playSound('delete');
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
      playSound('delete');
    }
  };

  // Backup Import/Export
  const handleExportData = () => {
    playSound('click');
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
            playSound('complete');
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

    if (activeCategory !== 'All') {
      result = result.filter((todo) => todo.category === activeCategory);
    }

    if (filterStatus === 'active') {
      result = result.filter((todo) => !todo.completed);
    } else if (filterStatus === 'completed') {
      result = result.filter((todo) => todo.completed);
    }

    if (filterPriority !== 'all') {
      result = result.filter((todo) => todo.priority === filterPriority);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (todo) =>
          todo.title.toLowerCase().includes(q) ||
          todo.description.toLowerCase().includes(q)
      );
    }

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
      return b.createdAt - a.createdAt;
    });

    return result;
  }, [todos, activeCategory, filterStatus, filterPriority, searchQuery, sortBy]);

  return (
    <div className={`min-h-screen text-slate-100 flex flex-col md:flex-row wallpaper-transition ${wallpaper}`}>
      
      {/* Sidebar Panel */}
      <aside className="w-full md:w-80 glass-panel p-6 flex flex-col gap-6 md:h-screen md:sticky md:top-0 overflow-y-auto z-10">
        
        {/* Brand/Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30 shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              <ListTodo className="w-6 h-6 text-indigo-400" />
            </div>
            <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-indigo-200 to-indigo-400 bg-clip-text text-transparent">
              ZenList
            </span>
          </div>
          
          {/* Audio Mute Toggle */}
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            title={isMuted ? 'Unmute Sounds' : 'Mute Sounds'}
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
          </button>
        </div>

        {/* Focus Timer (Pomodoro Widget) */}
        <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-4 flex flex-col gap-3 shadow-inner">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              Focus Timer
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
              timerMode === 'focus' ? 'bg-indigo-500/20 text-indigo-300' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {timerMode === 'focus' ? 'Focus' : timerMode === 'shortBreak' ? 'Short Break' : 'Long Break'}
            </span>
          </div>

          {/* Time Display */}
          <div className="text-center py-2">
            <div className="text-4xl font-extrabold font-mono tracking-wider text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.1)]">
              {formatTimerTime(timerSeconds)}
            </div>
          </div>

          {/* Quick Mode Buttons */}
          <div className="grid grid-cols-3 gap-1">
            <button 
              onClick={() => handleTimerModeChange('focus')}
              className={`text-[10px] py-1 rounded font-medium transition-all ${
                timerMode === 'focus' ? 'bg-indigo-500/30 text-white border border-indigo-500/30' : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Focus
            </button>
            <button 
              onClick={() => handleTimerModeChange('shortBreak')}
              className={`text-[10px] py-1 rounded font-medium transition-all ${
                timerMode === 'shortBreak' ? 'bg-emerald-500/30 text-white border border-emerald-500/30' : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Short
            </button>
            <button 
              onClick={() => handleTimerModeChange('longBreak')}
              className={`text-[10px] py-1 rounded font-medium transition-all ${
                timerMode === 'longBreak' ? 'bg-teal-500/30 text-white border border-teal-500/30' : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Long
            </button>
          </div>

          {/* Timer Action Controls */}
          <div className="flex gap-2 justify-center mt-1">
            <button 
              onClick={toggleTimer}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md ${
                timerIsRunning 
                  ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-900/30' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/30'
              }`}
            >
              {timerIsRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {timerIsRunning ? 'Pause' : 'Start'}
            </button>
            
            <button 
              onClick={resetTimer}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all border border-white/5"
              title="Reset Timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Categories Section */}
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 pl-2 mb-1">
            Categories
          </h2>
          <div className="flex flex-col gap-1">
            
            {/* All Tasks option */}
            <button
              onClick={() => { playSound('click'); setActiveCategory('All'); }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeCategory === 'All' 
                  ? 'bg-indigo-500/25 text-indigo-300 font-semibold border-l-4 border-indigo-500' 
                  : 'text-slate-300 hover:bg-white/5 hover:text-white border-l-4 border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Folder className="w-4 h-4 text-slate-400" />
                <span>All Tasks</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 bg-slate-950/40 text-slate-400 rounded-full font-bold">
                {todos.length}
              </span>
            </button>

            {/* Custom categories */}
            {categories.map((cat) => (
              <div key={cat} className="group flex items-center justify-between w-full">
                <button
                  onClick={() => { playSound('click'); setActiveCategory(cat); }}
                  className={`flex-1 flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    activeCategory === cat 
                      ? 'bg-indigo-500/25 text-indigo-300 font-semibold border-l-4 border-indigo-500' 
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border-l-4 border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Folder className="w-4 h-4 text-indigo-400/70" />
                    <span className="truncate max-w-[120px]">{cat}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 bg-slate-950/40 text-slate-400 rounded-full font-bold">
                    {getCategoryStats[cat]?.active || 0}
                  </span>
                </button>
                
                {/* Delete custom categories */}
                {!DEFAULT_CATEGORIES.includes(cat) && (
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-rose-400 transition-all rounded-lg ml-1"
                    title="Delete Category"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Category Trigger */}
        <button
          onClick={() => { playSound('click'); setShowAddCategoryModal(true); }}
          className="flex items-center justify-center gap-2 py-2 border border-dashed border-white/10 hover:border-indigo-400/40 hover:bg-indigo-500/5 text-slate-400 hover:text-indigo-300 rounded-xl text-xs font-semibold transition-all mt-1"
        >
          <FolderPlus className="w-4 h-4" />
          <span>New Category</span>
        </button>

        {/* Wallpapers Panel inside Sidebar */}
        <div className="mt-auto border-t border-white/10 pt-4 flex flex-col gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 pl-2">
            Themes & Wallpapers
          </span>
          <div className="flex justify-between items-center bg-slate-950/30 p-2 rounded-xl border border-white/5">
            {WALLPAPER_PRESETS.map((wp) => (
              <button
                key={wp.id}
                onClick={() => { playSound('click'); setWallpaper(wp.class); }}
                className={`w-7 h-7 rounded-full bg-gradient-to-br ${wp.color} transition-all duration-300 border-2 ${
                  wallpaper === wp.class 
                    ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.4)]' 
                    : 'border-transparent hover:scale-105 hover:border-white/40'
                }`}
                title={wp.name}
              />
            ))}
          </div>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="flex-1 p-4 md:p-8 flex flex-col gap-6 max-w-6xl mx-auto w-full z-10 overflow-y-auto">
        
        {/* Header Dashboard section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Zen Workspace
              <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Welcome back! You have <strong className="text-indigo-300 font-semibold">{stats.active}</strong> tasks active in your workspace.
            </p>
          </div>

          {/* Top group action buttons */}
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportData}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={() => { playSound('click'); fileInputRef.current?.click(); }}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900/60 border border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
              title="Import Data Backup"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>
            <button
              onClick={handleExportData}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900/60 border border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
              title="Export Data Backup"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              onClick={handleClearCompleted}
              disabled={stats.completed === 0}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
                stats.completed === 0 
                  ? 'opacity-40 cursor-not-allowed bg-slate-900/20 border-white/5 text-slate-500' 
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white shadow-sm'
              }`}
              title="Remove All Checked Tasks"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Completed</span>
            </button>
          </div>
        </header>

        {/* Dashboard Progress Tracker */}
        <div className="glass-panel rounded-2xl p-5 shadow-lg flex flex-col gap-2.5">
          <div className="flex justify-between items-center text-sm font-semibold">
            <span className="text-slate-300 flex items-center gap-1.5">
              Completion Progress
            </span>
            <span className="text-indigo-300 font-bold">{stats.percent}% Done</span>
          </div>
          <div className="w-full h-3 bg-slate-950/40 rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-teal-400 rounded-full transition-all duration-500"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        {/* Stats Grid Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between hover:border-white/15 transition-all">
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-white font-mono">{stats.total}</span>
              <span className="text-xs text-slate-400 font-medium mt-1">Total Tasks</span>
            </div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <ListTodo className="w-5 h-5" />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between hover:border-white/15 transition-all">
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-white font-mono">{stats.active}</span>
              <span className="text-xs text-slate-400 font-medium mt-1">Active Tasks</span>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 flex items-center justify-between hover:border-white/15 transition-all">
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-white font-mono">{stats.completed}</span>
              <span className="text-xs text-slate-400 font-medium mt-1">Completed</span>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className={`glass-panel rounded-2xl p-4 flex items-center justify-between transition-all border ${
            stats.overdue > 0 ? 'border-rose-500/30 bg-rose-950/20' : 'hover:border-white/15'
          }`}>
            <div className="flex flex-col">
              <span className={`text-2xl font-bold font-mono ${stats.overdue > 0 ? 'text-rose-400' : 'text-white'}`}>
                {stats.overdue}
              </span>
              <span className="text-xs text-slate-400 font-medium mt-1">Overdue Tasks</span>
            </div>
            <div className={`p-3 rounded-xl ${stats.overdue > 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-500/10 text-slate-400'}`}>
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Primary Workspace Card */}
        <div className="glass-panel rounded-3xl shadow-xl overflow-hidden flex flex-col">
          
          {/* Quick-add task bar */}
          <div className="p-5 border-b border-white/5 bg-slate-900/20">
            <form onSubmit={handleAddTodo} className="flex flex-col gap-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter a task title..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="flex-1 glass-input px-4 py-3 rounded-xl text-slate-100 text-sm shadow-inner"
                  required
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  
                  {/* Category picker */}
                  <select
                    value={newCategory || (activeCategory !== 'All' ? activeCategory : (categories[0] || 'Inbox'))}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="glass-input px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  {/* Priority selector */}
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="glass-input px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                  </select>

                  {/* Date picker */}
                  <div className="glass-input px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="date"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="bg-transparent border-none outline-none text-slate-200"
                    />
                  </div>
                </div>

                {/* Submit button */}
                <button 
                  type="submit" 
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-950/40 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Task</span>
                </button>
              </div>
            </form>
          </div>

          {/* Filtering and Search controls */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 border-b border-white/5 bg-slate-900/10">
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full glass-input pl-10 pr-4 py-2 rounded-xl text-xs text-slate-300"
              />
            </div>

            <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
              {/* Status filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'completed')}
                className="glass-input px-3 py-2 rounded-xl text-xs text-slate-300"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>

              {/* Priority filter */}
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="glass-input px-3 py-2 rounded-xl text-xs text-slate-300"
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              {/* Sorting options */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'dueDate' | 'priority' | 'creation')}
                className="glass-input px-3 py-2 rounded-xl text-xs text-slate-300"
              >
                <option value="creation">Sort: Added Date</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
              </select>
            </div>
          </div>

          {/* Todos List Area */}
          <ul className="flex flex-col divide-y divide-white/5 max-h-[500px] overflow-y-auto">
            {filteredAndSortedTodos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                <div className="p-4 bg-slate-900/40 rounded-full border border-white/5 text-indigo-400/60 mb-3 animate-bounce">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-white font-bold text-base">All caught up!</h3>
                <p className="text-slate-400 text-xs mt-1 max-w-sm">
                  {searchQuery || filterPriority !== 'all' || filterStatus !== 'all'
                    ? 'No tasks matched your search or filters.'
                    : 'Your workspace is clear. Take a deep breath or add a task!'}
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
                    className={`flex flex-col transition-all duration-300 hover:bg-white/[0.02] ${
                      todo.completed ? 'bg-slate-950/15' : ''
                    }`}
                  >
                    <li className="flex items-start gap-4 p-4 md:p-5">
                      
                      {/* Checkbox */}
                      <button
                        onClick={() => handleToggleTodo(todo.id)}
                        className={`mt-1 w-5.5 h-5.5 rounded-lg border-2 flex items-center justify-center transition-all checkbox-anim cursor-pointer ${
                          todo.completed
                            ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 border-transparent shadow-[0_0_10px_rgba(99,102,241,0.4)]'
                            : 'border-slate-500/50 hover:border-indigo-400 hover:bg-indigo-500/5'
                        }`}
                      >
                        {todo.completed && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </button>

                      {/* Detail block */}
                      <div className="flex-1 flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-sm font-semibold transition-all ${
                            todo.completed ? 'line-through text-slate-500 font-medium' : 'text-slate-100'
                          }`}>
                            {todo.title}
                          </span>
                          
                          {/* Priority badge */}
                          <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                            todo.priority === 'high' 
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/10' 
                              : todo.priority === 'medium'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                          }`}>
                            {todo.priority}
                          </span>

                          {/* Category badge */}
                          <span className="text-[9px] px-2 py-0.5 rounded bg-slate-900/60 text-indigo-300 font-semibold border border-white/5 flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" />
                            {todo.category}
                          </span>
                        </div>

                        {todo.description && (
                          <p className={`text-xs leading-relaxed max-w-2xl ${
                            todo.completed ? 'text-slate-600 line-through' : 'text-slate-400'
                          }`}>
                            {todo.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 mt-1 text-[10px]">
                          {/* Due Date badge */}
                          {todo.dueDate && (
                            <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md ${
                              isOverdueTask 
                                ? 'bg-rose-500/15 text-rose-400 font-bold border border-rose-500/10' 
                                : 'bg-slate-900/40 text-slate-400 border border-white/5'
                            }`}>
                              <Calendar className="w-3.5 h-3.5" />
                              <span>
                                {todo.dueDate}
                                {isOverdueTask && ' (Overdue)'}
                              </span>
                            </span>
                          )}

                          {/* Subtask count */}
                          {subtaskCount > 0 && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900/40 text-slate-400 border border-white/5">
                              <CheckSquare className="w-3 h-3 text-indigo-400" />
                              <span>
                                {completedSubtasks}/{subtaskCount} Subtasks
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-1.5 self-center">
                        <button
                          onClick={() => handleOpenEditDrawer(todo)}
                          className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl transition-all border border-transparent hover:border-indigo-500/10"
                          title="Edit Task / Subtasks"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTodo(todo)}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all border border-transparent hover:border-rose-500/10"
                          title="Delete Task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>

                    {/* Compact Subtasks view on main screen */}
                    {subtaskCount > 0 && (
                      <div className="pl-14 pr-5 pb-4 border-t border-dashed border-white/5 bg-slate-950/5">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2 mt-2">
                          Subtasks Checklist
                        </h4>
                        <ul className="flex flex-col gap-2">
                          {todo.subtasks.map((sub) => (
                            <li key={sub.id} className="flex items-center gap-2 text-xs">
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() => {
                                  setTodos((prev) =>
                                    prev.map((t) => {
                                      if (t.id === todo.id) {
                                        const updated = t.subtasks.map((s) => {
                                          if (s.id === sub.id) {
                                            const nextDone = !s.completed;
                                            playSound(nextDone ? 'complete' : 'click');
                                            return { ...s, completed: nextDone };
                                          }
                                          return s;
                                        });
                                        return { ...t, subtasks: updated };
                                      }
                                      return t;
                                    })
                                  );
                                }}
                                className="w-3.5 h-3.5 rounded border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <span className={sub.completed ? 'line-through text-slate-500 font-medium' : 'text-slate-300'}>
                                {sub.text}
                              </span>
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
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex justify-end animate-fade-in"
          onClick={handleSaveEdit}
        >
          <div 
            className="w-full max-w-md h-full bg-slate-900 border-l border-white/10 flex flex-col shadow-2xl relative animate-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <header className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
              <span className="text-lg font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-400" />
                Edit Task Details
              </span>
              <button 
                onClick={handleSaveEdit}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
              
              {/* Edit Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Task Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-100"
                  placeholder="Task Title"
                />
              </div>

              {/* Edit Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Description & Notes</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-100 min-h-[100px] resize-y"
                  placeholder="Add detailed task notes here..."
                />
              </div>

              {/* Edit Category */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-300"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Edit Priority */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Priority</label>
                <select
                  value={editPriority}
                  onChange={(e) => setEditPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-300"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              {/* Edit Due Date */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Due Date</label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-100"
                />
              </div>

              {/* Drawer Subtasks Checklist */}
              <div className="mt-2 flex flex-col gap-3">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Subtasks Checklist
                </label>
                
                {/* Checklist render */}
                <div className="flex flex-col gap-2">
                  {editingTodo.subtasks.map((sub) => (
                    <div 
                      key={sub.id} 
                      className="flex items-center justify-between bg-slate-950/40 px-3.5 py-2.5 rounded-xl border border-white/5 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          onChange={() => handleToggleSubtask(sub.id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className={sub.completed ? 'line-through text-slate-500 font-medium' : 'text-slate-300'}>
                          {sub.text}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteSubtask(sub.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-all"
                        title="Delete Subtask"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Subtask addition form */}
                <form onSubmit={handleAddSubtask} className="flex gap-2 mt-1">
                  <input
                    type="text"
                    placeholder="Add a new subtask..."
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    className="flex-1 glass-input px-3.5 py-2 rounded-xl text-xs"
                  />
                  <button 
                    type="submit" 
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-md shadow-indigo-950/30 flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* Drawer Footer */}
            <footer className="px-6 py-4 border-t border-white/5 flex justify-end bg-slate-950/20">
              <button 
                onClick={handleSaveEdit} 
                className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-950/40 transition-all text-center"
              >
                Save & Close
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showAddCategoryModal && (
        <div 
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowAddCategoryModal(false)}
        >
          <div 
            className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <header className="px-5 py-4 border-b border-white/5 flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-2">
                <FolderPlus className="w-4.5 h-4.5 text-indigo-400" />
                Add Category
              </span>
              <button
                onClick={() => setShowAddCategoryModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {/* Modal Body */}
            <div className="p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400">Category Name</label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Work, Shopping, Fitness"
                  className="glass-input px-3.5 py-2.5 rounded-xl text-sm"
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Modal Footer */}
            <footer className="px-5 py-3.5 border-t border-white/5 bg-slate-950/20 flex justify-end gap-2">
              <button
                onClick={() => setShowAddCategoryModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all border border-white/5"
              >
                Cancel
              </button>
              <button 
                onClick={handleAddCategory} 
                className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-950/20 transition-all"
              >
                Create
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Undo mechanism toast notification */}
      {showUndoToast && deletedTodo && (
        <div className="fixed bottom-6 right-6 bg-slate-900 border border-white/10 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-4 z-50 animate-bounce-short">
          <span className="text-xs font-medium text-slate-300">
            Task <strong className="text-white font-semibold">"{deletedTodo.title}"</strong> deleted.
          </span>
          <button 
            onClick={handleUndoDelete} 
            className="flex items-center gap-1 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-all"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
