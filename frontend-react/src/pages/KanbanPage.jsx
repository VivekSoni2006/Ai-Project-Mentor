import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  Plus,
  ListTodo,
  ChevronDown,
  FolderGit2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sparkles,
  GripVertical,
  Trash2,
  Check
} from 'lucide-react';

const API_BASE =import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
const EMPTY_TASKS = {
  TODO: [],
  IN_PROGRESS: [],
  REVIEW: [],
  DONE: []
};

const COLUMNS = [
  {
    id: 'TODO',
    title: 'Backlog / To Do',
    dotColor: 'bg-slate-500',
    accentColor: 'bg-slate-500',
    lightBg: 'bg-slate-100',
    borderTop: 'border-slate-400',
    icon: ListTodo
  },
  {
    id: 'IN_PROGRESS',
    title: 'In Progress',
    dotColor: 'bg-blue-600',
    accentColor: 'bg-blue-600',
    lightBg: 'bg-blue-50',
    borderTop: 'border-blue-600',
    icon: Clock
  },
  {
    id: 'REVIEW',
    title: 'Faculty Review',
    dotColor: 'bg-amber-500',
    accentColor: 'bg-amber-500',
    lightBg: 'bg-amber-50',
    borderTop: 'border-amber-500',
    icon: AlertCircle
  },
  {
    id: 'DONE',
    title: 'Completed & Verified',
    dotColor: 'bg-emerald-600',
    accentColor: 'bg-emerald-600',
    lightBg: 'bg-emerald-50',
    borderTop: 'border-emerald-600',
    icon: CheckCircle2
  }
];

function getProjectName(proj, idx = 0) {
  return proj?.project_details?.name || proj?.name || proj?.title || `Project ${idx + 1}`;
}

function readStoredProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function readStoredEmail() {
  try {
    const stored =
      JSON.parse(localStorage.getItem('user') || 'null') ||
      JSON.parse(localStorage.getItem('currentUser') || 'null') ||
      JSON.parse(localStorage.getItem('studentUser') || 'null') ||
      {};
    return stored?.email || stored?.user_email || '';
  } catch {
    return '';
  }
}

function normalizeTasksBoard(parsed) {
  return {
    TODO: Array.isArray(parsed?.TODO) ? parsed.TODO : [],
    IN_PROGRESS: Array.isArray(parsed?.IN_PROGRESS) ? parsed.IN_PROGRESS : [],
    REVIEW: Array.isArray(parsed?.REVIEW) ? parsed.REVIEW : [],
    DONE: Array.isArray(parsed?.DONE) ? parsed.DONE : []
  };
}

function SectionPickerDropdown({
  columns = COLUMNS,
  tasks = EMPTY_TASKS,
  value = 'TODO',
  onChange
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selectedCol = columns.find((c) => c.id === value) || columns[0];
  const SelectedIcon = selectedCol.icon;

  return (
    <div className="relative shrink-0" ref={pickerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select section for new card"
        className={`w-full sm:w-auto min-w-[215px] px-4 py-3.5 rounded-2xl border text-sm font-bold flex items-center justify-between gap-3 transition-all cursor-pointer shadow-xs ${
          open
            ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 ring-4 ring-blue-500/10'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 text-slate-800 dark:text-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${selectedCol.dotColor}`} />
          <SelectedIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="truncate">{selectedCol.title}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 transition-transform duration-150 shrink-0 ${
            open ? 'rotate-180 text-blue-600' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-40">
          <div className="px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800">
            Add Card To Section
          </div>
          <div className="p-1.5 space-y-1">
            {columns.map((col) => {
              const Icon = col.icon;
              const isSelected = col.id === value;
              const count = Array.isArray(tasks?.[col.id]) ? tasks[col.id].length : 0;

              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    onChange(col.id);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/90 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-extrabold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${col.dotColor}`} />
                    <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span className="truncate">{col.title}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${
                        isSelected
                          ? 'bg-blue-100 dark:bg-blue-900/70 text-blue-700 dark:text-blue-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                    {isSelected && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function KanbanPage({ user, activeBlueprint }) {
  const effectiveEmail = (user?.email || user?.user_email || readStoredEmail() || '').trim();

  const [projects, setProjects] = useState(() => readStoredProjects());
  const [selectedProject, setSelectedProject] = useState(() => {
    if (activeBlueprint?.project_details?.name || activeBlueprint?.name) {
      return activeBlueprint.project_details?.name || activeBlueprint.name;
    }
    const localList = readStoredProjects();
    return localList.length > 0 ? getProjectName(localList[0], 0) : '';
  });

  const [tasks, setTasks] = useState(EMPTY_TASKS);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [targetColumn, setTargetColumn] = useState('TODO');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const bpName = activeBlueprint?.project_details?.name || activeBlueprint?.name;
    if (bpName) {
      setSelectedProject(bpName);
    }
  }, [activeBlueprint]);

  useEffect(() => {
    const localList = readStoredProjects();
    if (localList.length > 0) {
      setProjects(localList);
      setSelectedProject((prev) => prev || getProjectName(localList[0], 0));
    }

    if (!effectiveEmail) return;

    axios
      .get(`${API_BASE}/api/user/history?email=${encodeURIComponent(effectiveEmail)}`)
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setProjects(res.data);
          try {
            localStorage.setItem('studentProjects', JSON.stringify(res.data));
          } catch {
            // ignore storage errors
          }
          setSelectedProject((prev) => prev || getProjectName(res.data[0], 0));
        }
      })
      .catch(() => {});
  }, [effectiveEmail]);

  useEffect(() => {
    if (!selectedProject) {
      setTasks(EMPTY_TASKS);
      return;
    }
    const storageKey = `kanban_tasks_${effectiveEmail || 'guest'}_${selectedProject}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setTasks(normalizeTasksBoard(JSON.parse(saved)));
      } catch (err) {
        console.error('Error parsing saved tasks:', err);
        setTasks(EMPTY_TASKS);
      }
    } else {
      setTasks(EMPTY_TASKS);
    }
  }, [selectedProject, effectiveEmail]);

  const saveTasksState = (newTasks) => {
    const normalized = normalizeTasksBoard(newTasks);
    setTasks(normalized);
    if (selectedProject) {
      const storageKey = `kanban_tasks_${effectiveEmail || 'guest'}_${selectedProject}`;
      localStorage.setItem(storageKey, JSON.stringify(normalized));
    }
  };

  const handleRemoveCard = (columnId, taskId) => {
    const currentCol = Array.isArray(tasks[columnId]) ? tasks[columnId] : [];
    const updatedCol = currentCol.filter((t) => t.id !== taskId);
    saveTasksState({
      ...tasks,
      [columnId]: updatedCol
    });
  };

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const { source, destination } = result;

    if (source.droppableId === destination.droppableId) {
      const column = Array.from(tasks[source.droppableId] || []);
      const [moved] = column.splice(source.index, 1);
      column.splice(destination.index, 0, moved);
      saveTasksState({ ...tasks, [source.droppableId]: column });
    } else {
      const sourceCol = Array.from(tasks[source.droppableId] || []);
      const destCol = Array.from(tasks[destination.droppableId] || []);
      const [moved] = sourceCol.splice(source.index, 1);
      destCol.splice(destination.index, 0, moved);

      saveTasksState({
        ...tasks,
        [source.droppableId]: sourceCol,
        [destination.droppableId]: destCol
      });
    }
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const colKey = COLUMNS.some((c) => c.id === targetColumn) ? targetColumn : 'TODO';
    const newTask = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      deadline: colKey === 'DONE' ? 'Completed' : 'Sprint Task',
      priority: colKey === 'DONE' ? 'Completed' : 'Standard'
    };
    const updated = {
      ...tasks,
      [colKey]: [newTask, ...(tasks[colKey] || [])]
    };
    saveTasksState(updated);
    setNewTaskTitle('');
  };

  return (
    <div className="max-w-7xl mx-auto p-8 sm:p-12 space-y-8 text-slate-900 dark:text-slate-100">
      {/* Top Header with Custom Project Selector Menu */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4 stroke-[2.5]" />
            Sprint Workflow
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Roadmap &amp; Tasks
          </h1>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mt-1">
            Track milestones, development stages, and faculty review checkpoints.
          </p>
        </div>

        {/* Custom Clean Project Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
            Active Workspace Project
          </div>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center justify-between gap-4 px-5 py-3 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-2xl shadow-xs transition-all cursor-pointer min-w-[260px]"
          >
            <div className="flex items-center gap-3 truncate">
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <FolderGit2 className="w-4 h-4 stroke-[2.4]" />
              </div>
              <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                {selectedProject || 'Select a project...'}
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 stroke-[2.5] transition-transform duration-200 ${
                isDropdownOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
              }`}
            />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>Select Project</span>
                <span>{projects.length} Available</span>
              </div>
              <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
                {projects.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs font-medium text-slate-400 text-center">
                    No saved projects available
                  </div>
                ) : (
                  projects.map((p, idx) => {
                    const pName = getProjectName(p, idx);
                    const isSelected = pName === selectedProject;
                    return (
                      <button
                        key={`${pName}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedProject(pName);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate pr-2">{pName}</span>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-white stroke-[2.5]" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Task Creation Input with Styled Target Section Picker */}
      <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-3 max-w-3xl">
        <div className="relative flex-1">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add new milestone or technical task..."
            className="w-full pl-5 pr-4 py-3.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all shadow-xs"
          />
        </div>

        <SectionPickerDropdown
          columns={COLUMNS}
          tasks={tasks}
          value={targetColumn}
          onChange={setTargetColumn}
        />

        <button
          type="submit"
          className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/25 active:scale-[0.98] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          Add Card
        </button>
      </form>

      {/* Board Columns */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {COLUMNS.map((col) => {
            const ColumnIcon = col.icon;
            const taskList = tasks[col.id] || [];

            return (
              <div
                key={col.id}
                className="bg-white dark:bg-slate-900 border-2 border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 flex flex-col min-h-[580px] shadow-xs"
              >
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl ${col.lightBg} dark:bg-slate-800 flex items-center justify-center`}
                    >
                      <ColumnIcon
                        className={`w-4 h-4 ${col.accentColor.replace('bg-', 'text-')} stroke-[2.5]`}
                      />
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
                      {col.title}
                    </h3>
                  </div>

                  <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black flex items-center justify-center">
                    {taskList.length}
                  </span>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 space-y-3 rounded-2xl transition-colors ${
                        snapshot.isDraggingOver ? 'bg-slate-50/80 dark:bg-slate-800/50' : ''
                      }`}
                    >
                      {taskList.length === 0 ? (
                        <div className="h-44 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center p-4 text-center">
                          <p className="text-xs font-bold text-slate-400 dark:text-slate-500">
                            No tasks in this stage
                          </p>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            Add a card or drag tasks here
                          </span>
                        </div>
                      ) : (
                        taskList.map((task, index) => (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                className={`p-4 rounded-2xl bg-white dark:bg-slate-800/90 border transition-all cursor-grab active:cursor-grabbing ${
                                  snapshot.isDragging
                                    ? 'border-blue-500 shadow-xl ring-4 ring-blue-500/10 rotate-1'
                                    : 'border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                                    {task.title}
                                  </p>
                                  <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveCard(col.id, task.id);
                                      }}
                                      onMouseDown={(e) => e.stopPropagation()}
                                      title="Remove card"
                                      aria-label={`Remove ${task.title}`}
                                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                    <GripVertical className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                                  </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-lg">
                                    {task.deadline}
                                  </span>

                                  <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-md">
                                    Sprint Item
                                  </span>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))
                      )}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}