// import React, { useState, useRef, useEffect, useMemo } from 'react';
// import axios from 'axios';
// import ReactMarkdown from 'react-markdown';
// import {
//   Bot,
//   Send,
//   User,
//   Trash2,
//   ChevronDown,
//   Check,
//   Award,
//   Cpu,
//   BookText,
//   Wrench,
//   Globe,
//   Plus,
//   History,
//   Square
// } from 'lucide-react';

// const API_BASE =import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

// const PERSONAS = [
//   { id: 'general', label: 'Lead Mentor', icon: Bot, badge: 'General' },
//   { id: 'viva', label: 'Viva Examiner', icon: Award, badge: 'Defense' },
//   { id: 'architecture', label: 'Architect', icon: Cpu, badge: 'Design' },
//   { id: 'thesis', label: 'Thesis Guide', icon: BookText, badge: 'Writing' },
//   { id: 'debugger', label: 'Debugger', icon: Wrench, badge: 'Code' }
// ];

// function getQuickPromptsForMode(personaId, isGeneral, projName) {
//   const targetLabel = isGeneral ? 'this project idea' : `"${projName || 'this selected project'}"`;

//   switch (personaId) {
//     case 'viva':
//       return [
//         {
//           label: '🎯 3 Tough Viva Questions',
//           prompt: `Ask 3 tough viva defense questions specifically about ${targetLabel}, its design choices, and edge cases.`
//         },
//         {
//           label: '🛡️ Defend Limitations & Risks',
//           prompt: `What weaknesses or limitations of ${targetLabel} would an external examiner challenge, and how do I defend them?`
//         },
//         {
//           label: '📊 Evaluation & Results Q&A',
//           prompt: `What metrics, test cases, and evaluation results should I highlight during viva defense for ${targetLabel}?`
//         }
//       ];

//     case 'architecture':
//       return [
//         {
//           label: '🏗️ Review Project Architecture',
//           prompt: `Analyze system components, data flow, and bottlenecks specifically for ${targetLabel}.`
//         },
//         {
//           label: '💡 Tech Stack Defense',
//           prompt: `Explain how to justify the architecture, database, and stack choices for ${targetLabel}.`
//         },
//         {
//           label: '⚡ Scalability & API Design',
//           prompt: `How should APIs, state/data persistence, and modular boundaries be structured for ${targetLabel}?`
//         }
//       ];

//     case 'thesis':
//       return [
//         {
//           label: '📚 IEEE Literature Tips',
//           prompt: `Suggest relevant research themes, baseline approaches, and IEEE reference angles for ${targetLabel}.`
//         },
//         {
//           label: '📝 Abstract & Problem Framing',
//           prompt: `Help structure a clear problem statement, objectives, and methodology outline for ${targetLabel}.`
//         },
//         {
//           label: '📌 Conclusion & Future Scope',
//           prompt: `Draft key takeaways, limitations, and future scope points for the report/thesis of ${targetLabel}.`
//         }
//       ];

//     case 'debugger':
//       return [
//         {
//           label: '🐛 Common Bugs & Edge Cases',
//           prompt: `List common runtime bugs, async/state issues, and edge cases to check in ${targetLabel}.`
//         },
//         {
//           label: '🧪 Testing & Validation Plan',
//           prompt: `Suggest practical unit, integration, and end-to-end test scenarios for ${targetLabel}.`
//         },
//         {
//           label: '🔍 Root-Cause Checklist',
//           prompt: `Give me a step-by-step debugging checklist for API, database, and UI state issues in ${targetLabel}.`
//         }
//       ];

//     case 'general':
//     default:
//       if (isGeneral) {
//         return [
//           {
//             label: '💡 Project Ideas',
//             prompt:
//               'Suggest 4 practical academic project ideas with core features, architecture, and dataset/API ideas.'
//           },
//           {
//             label: '🧭 Step-by-Step Guidance',
//             prompt:
//               'Give me a clear roadmap for planning, building, testing, and presenting a strong project.'
//           },
//           {
//             label: '❓ Random Tech Q&A',
//             prompt:
//               'Explain key trade-offs between REST APIs, WebSockets, and background queues in web apps.'
//           }
//         ];
//       }
//       return [
//         {
//           label: '🎯 3 Tough Viva Questions',
//           prompt: `Ask 3 tough viva defense questions specifically about ${targetLabel}, its architecture, and its problem statement.`
//         },
//         {
//           label: '🏗️ Review Project Architecture',
//           prompt: `Analyze scalability, data flow, and bottlenecks specifically for ${targetLabel}.`
//         },
//         {
//           label: '📚 IEEE Literature Tips',
//           prompt: `Suggest relevant research areas, baselines, and IEEE reference topics specifically for ${targetLabel}.`
//         },
//         {
//           label: '💡 Tech Stack Defense',
//           prompt: `Explain how to justify the domain, tools, and stack choices specifically for ${targetLabel}.`
//         }
//       ];
//   }
// }

// function getProjectTitle(proj) {
//   return proj?.project_details?.name || proj?.name || proj?.title || '';
// }

// function getProjectSlug(proj) {
//   const title = getProjectTitle(proj);
//   const raw = title || proj?.id || proj?._id || 'default_project';
//   return encodeURIComponent(String(raw).trim().toLowerCase());
// }

// function makeSessionTitle(firstUserMsg, index = 1) {
//   const clean = (firstUserMsg || '').replace(/\s+/g, ' ').trim();
//   if (!clean) return `Chat ${index}`;
//   return clean.length > 34 ? `${clean.slice(0, 34)}...` : clean;
// }

// function readAllStoredSessionsForUser(userKey) {
//   const prefix = `mentor_chat_history_${userKey}_`;
//   const commonKey = `mentor_common_chat_history_${userKey}`;
//   const collected = [];
//   const seenIds = new Set();

//   const addSessions = (arr, fallbackScope = '', fallbackProjectSlug = '') => {
//     if (!Array.isArray(arr)) return;
//     for (const item of arr) {
//       if (!item || typeof item !== 'object') continue;
//       const id = String(item.id || `legacy-${collected.length}`);
//       if (seenIds.has(id)) continue;
//       seenIds.add(id);
//       const isGen = item.isGeneralMode ?? fallbackScope === 'General';
//       collected.push({
//         ...item,
//         id,
//         isGeneralMode: Boolean(isGen),
//         projectSlug: item.projectSlug || (isGen ? '' : fallbackProjectSlug),
//         scopeLabel: item.scopeLabel || fallbackScope || (isGen ? 'General' : 'Project'),
//         messages: Array.isArray(item.messages) ? item.messages : []
//       });
//     }
//   };

//   try {
//     addSessions(JSON.parse(localStorage.getItem(commonKey) || '[]'));
//   } catch {
//     // ignore
//   }

//   try {
//     for (let i = 0; i < localStorage.length; i += 1) {
//       const k = localStorage.key(i);
//       if (!k || !k.startsWith(prefix)) continue;
//       const suffix = k.slice(prefix.length);
//       const isGen = suffix === 'general';
//       const slug = isGen ? '' : suffix.replace(/^project_/, '');
//       const scopeName = isGen ? 'General' : decodeURIComponent(slug);
//       addSessions(JSON.parse(localStorage.getItem(k) || '[]'), scopeName, slug);
//     }
//   } catch {
//     // ignore
//   }

//   return collected.slice(0, 50);
// }

// function readLocalProjects(propProjects) {
//   if (Array.isArray(propProjects) && propProjects.length > 0) return propProjects;
//   try {
//     const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
//     return Array.isArray(raw) ? raw : [];
//   } catch {
//     return [];
//   }
// }

// function createFreshSessionId() {
//   return `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
// }

// export default function ChatMentorPage({ user, activeBlueprint, projects: propProjects = [] }) {
//   const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
//   const [currentProject, setCurrentProject] = useState(() => {
//     const localList = readLocalProjects(propProjects);
//     return activeBlueprint || localList[0] || null;
//   });

//   // Start in General / New Chat on open just like ChatGPT / Gemini
//   const [generalMode, setGeneralMode] = useState(true);
//   const [selectedPersona, setSelectedPersona] = useState('general');

//   const [messages, setMessages] = useState([]);
//   const [currentSessionId, setCurrentSessionId] = useState(() => createFreshSessionId());
//   const [savedSessions, setSavedSessions] = useState([]);

//   const [inputQuery, setInputQuery] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [dropdownOpen, setDropdownOpen] = useState(false);
//   const [historyOpen, setHistoryOpen] = useState(false);

//   const messagesEndRef = useRef(null);
//   const dropdownRef = useRef(null);
//   const historyRef = useRef(null);
//   const abortControllerRef = useRef(null);
//   const activeSessionRef = useRef(currentSessionId);

//   useEffect(() => {
//     activeSessionRef.current = currentSessionId;
//   }, [currentSessionId]);

//   const userKey = useMemo(
//     () =>
//       encodeURIComponent(
//         String(user?.email || user?.user_email || 'guest').trim().toLowerCase()
//       ),
//     [user]
//   );

//   const commonHistoryKey = `mentor_common_chat_history_${userKey}`;

//   const currentName = generalMode
//     ? 'New Chat (General)'
//     : getProjectTitle(currentProject) || 'Select Project';
//   const currentDomain = generalMode
//     ? 'General'
//     : currentProject?.project_details?.domain || currentProject?.domain || 'General';

//   // Load all saved sessions on mount so History shows every saved chat across projects + General
//   useEffect(() => {
//     const merged = readAllStoredSessionsForUser(userKey);
//     setSavedSessions(merged);
//     try {
//       localStorage.setItem(commonHistoryKey, JSON.stringify(merged));
//     } catch {
//       // ignore
//     }
//   }, [userKey, commonHistoryKey]);

//   const cancelInFlightRequest = () => {
//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//       abortControllerRef.current = null;
//     }
//     setLoading(false);
//   };

//   // Selecting a specific project opens its latest saved chat if one exists, or a fresh chat if none yet
//   const handleSelectProject = (proj) => {
//     cancelInFlightRequest();
//     setGeneralMode(false);
//     setCurrentProject(proj);
//     setDropdownOpen(false);
//     setInputQuery('');

//     const slug = getProjectSlug(proj);
//     const latestForProject = savedSessions.find(
//       (s) => !s.isGeneralMode && s.projectSlug === slug && Array.isArray(s.messages) && s.messages.length > 0
//     );

//     if (latestForProject) {
//       activeSessionRef.current = latestForProject.id;
//       setCurrentSessionId(latestForProject.id);
//       setMessages(latestForProject.messages);
//     } else {
//       const freshId = createFreshSessionId();
//       activeSessionRef.current = freshId;
//       setCurrentSessionId(freshId);
//       setMessages([]);
//     }
//   };

//   // Switching to General / New Chat starts a fresh blank chat
//   const handleSwitchToGeneralNewChat = () => {
//     cancelInFlightRequest();
//     setGeneralMode(true);
//     setDropdownOpen(false);
//     setHistoryOpen(false);
//     setInputQuery('');
//     const freshId = createFreshSessionId();
//     activeSessionRef.current = freshId;
//     setCurrentSessionId(freshId);
//     setMessages([]);
//   };

//   // "+ New Chat" starts a fresh blank chat in the active context (General or selected project)
//   const handleStartNewChat = () => {
//     cancelInFlightRequest();
//     const freshId = createFreshSessionId();
//     activeSessionRef.current = freshId;
//     setCurrentSessionId(freshId);
//     setMessages([]);
//     setInputQuery('');
//     setHistoryOpen(false);
//   };

//   const saveSessionSnapshot = (
//     sessionId,
//     nextMsgs,
//     firstUserPrompt = '',
//     persona = 'general',
//     isGen = false,
//     proj = null
//   ) => {
//     if (!Array.isArray(nextMsgs) || nextMsgs.length === 0) return;

//     const projTitle = getProjectTitle(proj);
//     const scopeLabel = isGen ? 'General' : projTitle || 'Project';
//     const projectSlug = isGen ? '' : getProjectSlug(proj);

//     setSavedSessions((prev) => {
//       const existingIdx = prev.findIndex((s) => s.id === sessionId);
//       const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

//       let nextList;
//       if (existingIdx >= 0) {
//         const existing = prev[existingIdx];
//         const updatedItem = {
//           ...existing,
//           title:
//             existing.title && !existing.title.startsWith('Chat ')
//               ? existing.title
//               : makeSessionTitle(firstUserPrompt || existing.title, prev.length),
//           updatedAt: nowLabel,
//           persona,
//           isGeneralMode: Boolean(isGen),
//           projectSlug: existing.projectSlug || projectSlug,
//           scopeLabel: existing.scopeLabel || scopeLabel,
//           messages: nextMsgs
//         };
//         nextList = [updatedItem, ...prev.filter((_, i) => i !== existingIdx)];
//       } else {
//         const newItem = {
//           id: sessionId,
//           title: makeSessionTitle(firstUserPrompt, prev.length + 1),
//           updatedAt: nowLabel,
//           persona,
//           isGeneralMode: Boolean(isGen),
//           projectSlug,
//           scopeLabel,
//           messages: nextMsgs
//         };
//         nextList = [newItem, ...prev];
//       }

//       const capped = nextList.slice(0, 50);
//       try {
//         localStorage.setItem(commonHistoryKey, JSON.stringify(capped));
//       } catch {
//         // ignore storage quota errors
//       }
//       return capped;
//     });
//   };

//   const handleLoadPastSession = (session) => {
//     if (!session) return;
//     cancelInFlightRequest();

//     if (session.isGeneralMode) {
//       setGeneralMode(true);
//     } else if (session.projectSlug) {
//       setGeneralMode(false);
//       const matched = projects.find((p) => getProjectSlug(p) === session.projectSlug);
//       if (matched) {
//         setCurrentProject(matched);
//       }
//     }

//     activeSessionRef.current = session.id;
//     setCurrentSessionId(session.id);
//     setMessages(Array.isArray(session.messages) ? session.messages : []);
//     if (session.persona && PERSONAS.some((p) => p.id === session.persona)) {
//       setSelectedPersona(session.persona);
//     }
//     setHistoryOpen(false);
//   };

//   const handleDeleteSession = (e, sessionId) => {
//     e.stopPropagation();
//     setSavedSessions((prev) => {
//       const next = prev.filter((s) => s.id !== sessionId);
//       try {
//         localStorage.setItem(commonHistoryKey, JSON.stringify(next));
//       } catch {
//         // ignore
//       }
//       return next;
//     });
//     if (currentSessionId === sessionId) {
//       handleStartNewChat();
//     }
//   };

//   useEffect(() => {
//     function handleClickOutside(event) {
//       if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
//         setDropdownOpen(false);
//       }
//       if (historyRef.current && !historyRef.current.contains(event.target)) {
//         setHistoryOpen(false);
//       }
//     }
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   useEffect(() => {
//     const localList = readLocalProjects(propProjects);
//     if (localList.length > 0) {
//       setProjects(localList);
//     }
//   }, [propProjects]);

//   useEffect(() => {
//     if (user?.email) {
//       axios
//         .get(`${API_BASE}/api/user/history?email=${encodeURIComponent(user.email)}`)
//         .then((res) => {
//           const list = Array.isArray(res.data) ? res.data : [];
//           if (list.length > 0) {
//             setProjects(list);
//             setCurrentProject((prev) => prev || list[0]);
//           }
//         })
//         .catch(() => {});
//     }
//   }, [user?.email]);

//   useEffect(() => {
//     if (activeBlueprint && !currentProject) {
//       setCurrentProject(activeBlueprint);
//     } else if (projects.length > 0 && !currentProject) {
//       setCurrentProject(projects[0]);
//     }
//   }, [activeBlueprint, projects, currentProject]);

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
//   };

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages, loading]);

//   const executeSend = async (queryText) => {
//     const userMsg = String(queryText || '').trim();
//     if (!userMsg || loading) return;

//     const isGeneralThread = generalMode;
//     const threadProject = currentProject;
//     const reqSessionId = activeSessionRef.current;
//     const reqPersona = selectedPersona;

//     setInputQuery('');

//     const nextWithUser = [...messages, { sender: 'user', text: userMsg, persona: reqPersona }];
//     setMessages(nextWithUser);
//     saveSessionSnapshot(
//       reqSessionId,
//       nextWithUser,
//       userMsg,
//       reqPersona,
//       isGeneralThread,
//       threadProject
//     );

//     if (abortControllerRef.current) {
//       abortControllerRef.current.abort();
//     }
//     const controller = new AbortController();
//     abortControllerRef.current = controller;
//     setLoading(true);

//     const selectedProjName = getProjectTitle(threadProject) || 'Selected Capstone Project';
//     const projName = isGeneralThread ? 'General Chat Assistant' : selectedProjName;

//     const projContext = isGeneralThread
//       ? 'Scope: General open-ended chatbot. Answer questions about any project, suggest project ideas, and give practical engineering guidance.'
//       : `
// STRICT PROJECT LOCK: Answer ONLY for the selected project "${selectedProjName}". Do NOT give generic templates or ideas from unrelated projects.
// - Project Name: ${selectedProjName}
// - Domain: ${threadProject?.project_details?.domain || threadProject?.domain || 'Engineering'}
// - Problem Statement: ${
//           threadProject?.project_details?.problem_statement ||
//           threadProject?.problem_statement ||
//           threadProject?.summary ||
//           'Not specified'
//         }
// - Scope & Objectives: ${threadProject?.scope_definition || 'Not specified'}
// - Architecture & Stack: ${threadProject?.technology_stack || threadProject?.preferred_tech || 'Not specified'}
// - Evaluation / Timeline: ${threadProject?.timeline_milestones || threadProject?.idea_evaluation || 'Not specified'}
// `.trim();

//     const finalQuery = isGeneralThread ? userMsg : `[Project: ${selectedProjName}] ${userMsg}`;

//     try {
//       const res = await axios.post(
//         `${API_BASE}/api/mentor/chat`,
//         {
//           project_name: projName,
//           context: projContext,
//           query: finalQuery,
//           mode: reqPersona
//         },
//         {
//           timeout: 30000,
//           signal: controller.signal
//         }
//       );

//       const data = res.data || {};
//       const replyText =
//         data.reply ||
//         data.response ||
//         data.answer ||
//         data.message ||
//         data.text ||
//         (typeof data === 'string' ? data : '') ||
//         'The AI Mentor returned an empty response. Please try asking again.';

//       const botMsg = { sender: 'bot', text: String(replyText), persona: reqPersona };

//       if (activeSessionRef.current === reqSessionId) {
//         setMessages((prev) => {
//           const updated = [...prev, botMsg];
//           saveSessionSnapshot(
//             reqSessionId,
//             updated,
//             userMsg,
//             reqPersona,
//             isGeneralThread,
//             threadProject
//           );
//           return updated;
//         });
//       }
//     } catch (err) {
//       if (axios.isCancel(err) || err?.name === 'CanceledError') {
//         return;
//       }
//       console.error('AI Mentor chat error:', err);
//       const isTimeout = err?.code === 'ECONNABORTED';
//       const backendDetail = err?.response?.data?.detail;
//       const errText = isTimeout
//         ? 'Request timed out after 30 seconds. Check that the backend AI service is responsive and try again.'
//         : backendDetail
//         ? `Backend error: ${backendDetail}`
//         : `Could not reach the AI Mentor backend (${API_BASE}). Please verify the FastAPI server is running.`;

//       if (activeSessionRef.current === reqSessionId) {
//         setMessages((prev) => {
//           const updated = [...prev, { sender: 'bot', text: errText, persona: reqPersona }];
//           saveSessionSnapshot(
//             reqSessionId,
//             updated,
//             userMsg,
//             reqPersona,
//             isGeneralThread,
//             threadProject
//           );
//           return updated;
//         });
//       }
//     } finally {
//       if (abortControllerRef.current === controller) {
//         abortControllerRef.current = null;
//       }
//       setLoading(false);
//     }
//   };

//   const handleSendMessage = (e) => {
//     e?.preventDefault();
//     if (!inputQuery.trim() || loading) return;
//     executeSend(inputQuery.trim());
//   };

//   const activeQuickPrompts = useMemo(
//     () => getQuickPromptsForMode(selectedPersona, generalMode, currentName),
//     [selectedPersona, generalMode, currentName]
//   );

//   return (
//     <div className="p-3 sm:p-6 flex flex-col items-center justify-center min-h-full text-slate-900 dark:text-slate-100 transition-colors">
//       <div className="h-[calc(100vh-3rem)] flex flex-col overflow-hidden max-w-6xl mx-auto w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xs transition-colors">
//         {/* 1. FIXED TOP HEADER */}
//         <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900 z-10">
//           <div className="flex items-center gap-3 min-w-0">
//             <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center font-black shrink-0">
//               <Bot className="w-5 h-5" />
//             </div>
//             <div className="min-w-0">
//               <div className="flex items-center gap-2">
//                 <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
//                   AI Mentor &amp; Project Chatbot
//                 </h2>
//                 <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wider shrink-0">
//                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
//                   Online
//                 </span>
//               </div>
//             </div>
//           </div>

//           {/* New Chat + Common History + Project Selector + Clear */}
//           <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
//             <button
//               type="button"
//               onClick={handleStartNewChat}
//               className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
//             >
//               <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
//               <span>New Chat</span>
//             </button>

//             <div className="relative" ref={historyRef}>
//               <button
//                 type="button"
//                 onClick={() => setHistoryOpen(!historyOpen)}
//                 className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0"
//               >
//                 <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />
//                 <span>History ({savedSessions.length})</span>
//                 <ChevronDown
//                   className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
//                     historyOpen ? 'rotate-180' : ''
//                   }`}
//                 />
//               </button>

//               {historyOpen && (
//                 <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-1.5 space-y-1 max-h-64 overflow-y-auto">
//                   <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
//                     All Saved Chats ({savedSessions.length})
//                   </div>
//                   {savedSessions.length === 0 ? (
//                     <div className="px-3 py-4 text-xs text-slate-400 text-center">
//                       No saved chats yet. Start typing below.
//                     </div>
//                   ) : (
//                     savedSessions.map((session) => {
//                       const isCurrent = session.id === currentSessionId && messages.length > 0;
//                       return (
//                         <div
//                           key={session.id}
//                           onClick={() => handleLoadPastSession(session)}
//                           className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
//                             isCurrent
//                               ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
//                               : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
//                           }`}
//                         >
//                           <div className="min-w-0 flex-1">
//                             <div className="truncate">{session.title}</div>
//                             <div className="text-[10px] text-slate-400 font-medium truncate">
//                               {session.scopeLabel ? `${session.scopeLabel} • ` : ''}
//                               {session.updatedAt || 'Saved'}
//                             </div>
//                           </div>
//                           <button
//                             type="button"
//                             onClick={(e) => handleDeleteSession(e, session.id)}
//                             title="Delete chat"
//                             aria-label={`Delete ${session.title}`}
//                             className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
//                           >
//                             <Trash2 className="w-3.5 h-3.5" />
//                           </button>
//                         </div>
//                       );
//                     })
//                   )}
//                 </div>
//               )}
//             </div>

//             <div className="relative min-w-0" ref={dropdownRef}>
//               <button
//                 type="button"
//                 onClick={() => setDropdownOpen(!dropdownOpen)}
//                 className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-xs font-bold text-slate-800 dark:text-slate-200 transition-all cursor-pointer max-w-full"
//               >
//                 <span className="truncate max-w-[150px] sm:max-w-[190px] font-black text-slate-900 dark:text-white">
//                   {currentName}
//                 </span>
//                 <span className="hidden sm:inline-block max-w-[130px] truncate px-2 py-0.5 rounded bg-blue-100/80 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 text-[10px] uppercase font-black shrink-0">
//                   {currentDomain}
//                 </span>
//                 <ChevronDown
//                   className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
//                     dropdownOpen ? 'rotate-180' : ''
//                   }`}
//                 />
//               </button>

//               {dropdownOpen && (
//                 <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-1.5 space-y-1 max-h-64 overflow-y-auto">
//                   <button
//                     type="button"
//                     onClick={handleSwitchToGeneralNewChat}
//                     className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
//                       generalMode
//                         ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
//                         : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
//                     }`}
//                   >
//                     <span className="inline-flex items-center gap-2 truncate">
//                       <Globe className="w-3.5 h-3.5 shrink-0" />
//                       <span className="truncate">New Chat / General</span>
//                     </span>
//                     {generalMode && (
//                       <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 stroke-[3]" />
//                     )}
//                   </button>

//                   {projects.map((proj, idx) => {
//                     const pName = getProjectTitle(proj) || `Project ${idx + 1}`;
//                     const isSel =
//                       !generalMode && getProjectSlug(currentProject) === getProjectSlug(proj);
//                     return (
//                       <button
//                         key={proj.id || proj._id || idx}
//                         type="button"
//                         onClick={() => handleSelectProject(proj)}
//                         className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
//                           isSel
//                             ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
//                             : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
//                         }`}
//                       >
//                         <span className="truncate flex-1 text-left">{pName}</span>
//                         {isSel && (
//                           <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 stroke-[3]" />
//                         )}
//                       </button>
//                     );
//                   })}
//                 </div>
//               )}
//             </div>

//             <button
//               type="button"
//               onClick={handleStartNewChat}
//               title="Clear Current Chat"
//               aria-label="Clear Current Chat"
//               className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-all cursor-pointer shrink-0"
//             >
//               <Trash2 className="w-4 h-4" />
//             </button>
//           </div>
//         </div>

//         {/* 2. PERSONA SELECTOR TOOLBAR */}
//         <div className="px-4 sm:px-6 py-2.5 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
//           <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">
//             Mentor Mode:
//           </span>
//           {PERSONAS.map((p) => {
//             const Icon = p.icon;
//             const active = selectedPersona === p.id;
//             return (
//               <button
//                 key={p.id}
//                 type="button"
//                 onClick={() => setSelectedPersona(p.id)}
//                 className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
//                   active
//                     ? 'bg-blue-600 text-white shadow-xs font-black'
//                     : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
//                 }`}
//               >
//                 <Icon
//                   className={`w-3.5 h-3.5 ${
//                     active ? 'text-white' : 'text-blue-600 dark:text-blue-400'
//                   }`}
//                 />
//                 <span>{p.label}</span>
//               </button>
//             );
//           })}
//         </div>

//         {/* 3. MIDDLE CHAT SCROLL AREA */}
//         <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
//           {messages.length === 0 && !loading ? (
//             <div className="h-full min-h-[240px]" />
//           ) : (
//             messages.map((msg, index) => {
//               const isUser = msg.sender === 'user' || msg.role === 'user';
//               const textContent = msg.text || msg.content || '';
//               return (
//                 <div
//                   key={index}
//                   className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
//                 >
//                   <div
//                     className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs shadow-xs ${
//                       isUser
//                         ? 'bg-slate-900 dark:bg-slate-800 text-white'
//                         : 'bg-blue-600 text-white shadow-blue-500/20'
//                     }`}
//                   >
//                     {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 stroke-[2.5]" />}
//                   </div>

//                   <div
//                     className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
//                       isUser
//                         ? 'bg-blue-600 text-white rounded-tr-xs font-medium'
//                         : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-xs shadow-2xs'
//                     }`}
//                   >
//                     {isUser ? (
//                       <p className="whitespace-pre-wrap">{textContent}</p>
//                     ) : (
//                       <ReactMarkdown
//                         components={{
//                           p: ({ node, ...props }) => (
//                             <p className="mb-2.5 last:mb-0 leading-relaxed" {...props} />
//                           ),
//                           strong: ({ node, ...props }) => (
//                             <strong className="font-bold text-slate-950 dark:text-white" {...props} />
//                           ),
//                           ul: ({ node, ...props }) => (
//                             <ul className="list-disc list-outside ml-5 mb-3 space-y-1.5" {...props} />
//                           ),
//                           ol: ({ node, ...props }) => (
//                             <ol
//                               className="list-decimal list-outside ml-5 mb-3 space-y-1.5"
//                               {...props}
//                             />
//                           ),
//                           li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
//                           code: ({ node, inline, className, children, ...props }) => {
//                             const match = /language-(\w+)/.exec(className || '');
//                             if (!inline && match) {
//                               return (
//                                 <pre className="my-2.5 rounded-xl bg-slate-950 text-slate-100 p-3 font-mono text-xs overflow-x-auto border border-slate-800">
//                                   <code className={className} {...props}>
//                                     {children}
//                                   </code>
//                                 </pre>
//                               );
//                             }
//                             return (
//                               <code
//                                 className="bg-slate-200/80 dark:bg-slate-700 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded font-mono text-xs font-bold"
//                                 {...props}
//                               >
//                                 {children}
//                               </code>
//                             );
//                           },
//                           pre: ({ node, children, ...props }) => <>{children}</>
//                         }}
//                       >
//                         {textContent}
//                       </ReactMarkdown>
//                     )}
//                   </div>
//                 </div>
//               );
//             })
//           )}

//           {loading && (
//             <div className="flex items-start gap-3">
//               <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-xs animate-pulse">
//                 <Bot className="w-4 h-4 stroke-[2.5]" />
//               </div>
//               <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-xs p-4 flex items-center gap-3 shadow-2xs">
//                 <div className="flex items-center gap-1.5">
//                   <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" />
//                   <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]" />
//                   <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]" />
//                 </div>
//                 <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
//                   Consulting {PERSONAS.find((p) => p.id === selectedPersona)?.label}...
//                 </span>
//                 <button
//                   type="button"
//                   onClick={cancelInFlightRequest}
//                   className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200/80 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-[11px] font-bold transition-colors cursor-pointer"
//                 >
//                   <Square className="w-3 h-3 fill-current" />
//                   <span>Stop</span>
//                 </button>
//               </div>
//             </div>
//           )}
//           <div ref={messagesEndRef} />
//         </div>

//         {/* 4. QUICK PROMPT CHIPS (DYNAMIC PER MENTOR MODE) */}
//         <div className="px-4 sm:px-6 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/60 flex flex-wrap items-center gap-2 shrink-0">
//           <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
//             Quick Prompts:
//           </span>
//           {activeQuickPrompts.map((qp, idx) => (
//             <button
//               key={`${selectedPersona}-${idx}`}
//               type="button"
//               disabled={loading}
//               onClick={() => executeSend(qp.prompt)}
//               className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
//             >
//               {qp.label}
//             </button>
//           ))}
//         </div>

//         {/* 5. BOTTOM INPUT BAR */}
//         <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
//           <form onSubmit={handleSendMessage} className="relative flex items-center">
//             <input
//               type="text"
//               value={inputQuery}
//               onChange={(e) => setInputQuery(e.target.value)}
//               placeholder={
//                 generalMode
//                   ? 'Ask for project ideas, project guidance, or any random question...'
//                   : `Ask strictly about "${currentName}"...`
//               }
//               className="w-full pl-5 pr-14 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/40 transition-all"
//             />
//             <button
//               type="submit"
//               disabled={!inputQuery.trim() || loading}
//               className="absolute right-2.5 p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
//             >
//               <Send className="w-4 h-4" />
//             </button>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }


import React, { useState, useRef, useEffect, useMemo } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  Send,
  User,
  Trash2,
  ChevronDown,
  Check,
  Award,
  Cpu,
  BookText,
  Wrench,
  Globe,
  Plus,
  History,
  Square
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');

const PERSONAS = [
  { id: 'general', label: 'Lead Mentor', icon: Bot, badge: 'General' },
  { id: 'viva', label: 'Viva Examiner', icon: Award, badge: 'Defense' },
  { id: 'architecture', label: 'Architect', icon: Cpu, badge: 'Design' },
  { id: 'thesis', label: 'Thesis Guide', icon: BookText, badge: 'Writing' },
  { id: 'debugger', label: 'Debugger', icon: Wrench, badge: 'Code' }
];

function getQuickPromptsForMode(personaId, isGeneral, projName) {
  const targetLabel = isGeneral ? 'this project idea' : `"${projName || 'this selected project'}"`;

  switch (personaId) {
    case 'viva':
      return [
        {
          label: '🎯 3 Tough Viva Questions',
          prompt: `Ask 3 tough viva defense questions specifically about ${targetLabel}, its design choices, and edge cases.`
        },
        {
          label: '🛡️ Defend Limitations & Risks',
          prompt: `What weaknesses or limitations of ${targetLabel} would an external examiner challenge, and how do I defend them?`
        },
        {
          label: '📊 Evaluation & Results Q&A',
          prompt: `What metrics, test cases, and evaluation results should I highlight during viva defense for ${targetLabel}?`
        }
      ];

    case 'architecture':
      return [
        {
          label: '🏗️ Review Project Architecture',
          prompt: `Analyze system components, data flow, and bottlenecks specifically for ${targetLabel}.`
        },
        {
          label: '💡 Tech Stack Defense',
          prompt: `Explain how to justify the architecture, database, and stack choices for ${targetLabel}.`
        },
        {
          label: '⚡ Scalability & API Design',
          prompt: `How should APIs, state/data persistence, and modular boundaries be structured for ${targetLabel}?`
        }
      ];

    case 'thesis':
      return [
        {
          label: '📚 IEEE Literature Tips',
          prompt: `Suggest relevant research themes, baseline approaches, and IEEE reference angles for ${targetLabel}.`
        },
        {
          label: '📝 Abstract & Problem Framing',
          prompt: `Help structure a clear problem statement, objectives, and methodology outline for ${targetLabel}.`
        },
        {
          label: '📌 Conclusion & Future Scope',
          prompt: `Draft key takeaways, limitations, and future scope points for the report/thesis of ${targetLabel}.`
        }
      ];

    case 'debugger':
      return [
        {
          label: '🐛 Common Bugs & Edge Cases',
          prompt: `List common runtime bugs, async/state issues, and edge cases to check in ${targetLabel}.`
        },
        {
          label: '🧪 Testing & Validation Plan',
          prompt: `Suggest practical unit, integration, and end-to-end test scenarios for ${targetLabel}.`
        },
        {
          label: '🔍 Root-Cause Checklist',
          prompt: `Give me a step-by-step debugging checklist for API, database, and UI state issues in ${targetLabel}.`
        }
      ];

    case 'general':
    default:
      if (isGeneral) {
        return [
          {
            label: '💡 Project Ideas',
            prompt:
              'Suggest 4 practical academic project ideas with core features, architecture, and dataset/API ideas.'
          },
          {
            label: '🧭 Step-by-Step Guidance',
            prompt:
              'Give me a clear roadmap for planning, building, testing, and presenting a strong project.'
          },
          {
            label: '❓ Random Tech Q&A',
            prompt:
              'Explain key trade-offs between REST APIs, WebSockets, and background queues in web apps.'
          }
        ];
      }
      return [
        {
          label: '🎯 3 Tough Viva Questions',
          prompt: `Ask 3 tough viva defense questions specifically about ${targetLabel}, its architecture, and its problem statement.`
        },
        {
          label: '🏗️ Review Project Architecture',
          prompt: `Analyze scalability, data flow, and bottlenecks specifically for ${targetLabel}.`
        },
        {
          label: '📚 IEEE Literature Tips',
          prompt: `Suggest relevant research areas, baselines, and IEEE reference topics specifically for ${targetLabel}.`
        },
        {
          label: '💡 Tech Stack Defense',
          prompt: `Explain how to justify the domain, tools, and stack choices specifically for ${targetLabel}.`
        }
      ];
  }
}

function getProjectTitle(proj) {
  return proj?.project_details?.name || proj?.name || proj?.title || '';
}

function getProjectSlug(proj) {
  const title = getProjectTitle(proj);
  const raw = title || proj?.id || proj?._id || 'default_project';
  return encodeURIComponent(String(raw).trim().toLowerCase());
}

function makeSessionTitle(firstUserMsg, index = 1) {
  const clean = (firstUserMsg || '').replace(/\s+/g, ' ').trim();
  if (!clean) return `Chat ${index}`;
  return clean.length > 34 ? `${clean.slice(0, 34)}...` : clean;
}

function readAllStoredSessionsForUser(userKey) {
  const prefix = `mentor_chat_history_${userKey}_`;
  const commonKey = `mentor_common_chat_history_${userKey}`;
  const collected = [];
  const seenIds = new Set();

  const addSessions = (arr, fallbackScope = '', fallbackProjectSlug = '') => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const id = String(item.id || `legacy-${collected.length}`);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const isGen = item.isGeneralMode ?? fallbackScope === 'General';
      collected.push({
        ...item,
        id,
        isGeneralMode: Boolean(isGen),
        projectSlug: item.projectSlug || (isGen ? '' : fallbackProjectSlug),
        scopeLabel: item.scopeLabel || fallbackScope || (isGen ? 'General' : 'Project'),
        messages: Array.isArray(item.messages) ? item.messages : []
      });
    }
  };

  try {
    addSessions(JSON.parse(localStorage.getItem(commonKey) || '[]'));
  } catch {
    // ignore
  }

  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const suffix = k.slice(prefix.length);
      const isGen = suffix === 'general';
      const slug = isGen ? '' : suffix.replace(/^project_/, '');
      const scopeName = isGen ? 'General' : decodeURIComponent(slug);
      addSessions(JSON.parse(localStorage.getItem(k) || '[]'), scopeName, slug);
    }
  } catch {
    // ignore
  }

  return collected.slice(0, 50);
}

function readLocalProjects(propProjects) {
  if (Array.isArray(propProjects) && propProjects.length > 0) return propProjects;
  try {
    const raw = JSON.parse(localStorage.getItem('studentProjects') || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function createFreshSessionId() {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ChatMentorPage({ user, activeBlueprint, projects: propProjects = [] }) {
  const [projects, setProjects] = useState(() => readLocalProjects(propProjects));
  const [currentProject, setCurrentProject] = useState(() => {
    const localList = readLocalProjects(propProjects);
    return activeBlueprint || localList[0] || null;
  });

  // Start in General / New Chat on open just like ChatGPT / Gemini
  const [generalMode, setGeneralMode] = useState(true);
  const [selectedPersona, setSelectedPersona] = useState('general');

  const [messages, setMessages] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(() => createFreshSessionId());
  const [savedSessions, setSavedSessions] = useState([]);

  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const dropdownRef = useRef(null);
  const historyRef = useRef(null);
  const abortControllerRef = useRef(null);
  const activeSessionRef = useRef(currentSessionId);

  useEffect(() => {
    activeSessionRef.current = currentSessionId;
  }, [currentSessionId]);

  const userKey = useMemo(
    () =>
      encodeURIComponent(
        String(user?.email || user?.user_email || 'guest').trim().toLowerCase()
      ),
    [user]
  );

  const commonHistoryKey = `mentor_common_chat_history_${userKey}`;

  const currentName = generalMode
    ? 'New Chat (General)'
    : getProjectTitle(currentProject) || 'Select Project';
  const currentDomain = generalMode
    ? 'General'
    : currentProject?.project_details?.domain || currentProject?.domain || 'General';

  // Load all saved sessions on mount so History shows every saved chat across projects + General
  useEffect(() => {
    const merged = readAllStoredSessionsForUser(userKey);
    setSavedSessions(merged);
    try {
      localStorage.setItem(commonHistoryKey, JSON.stringify(merged));
    } catch {
      // ignore
    }
  }, [userKey, commonHistoryKey]);

  const cancelInFlightRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  };

  // Selecting a specific project opens its latest saved chat if one exists, or a fresh chat if none yet
  const handleSelectProject = (proj) => {
    cancelInFlightRequest();
    setGeneralMode(false);
    setCurrentProject(proj);
    setDropdownOpen(false);
    setInputQuery('');

    const slug = getProjectSlug(proj);
    const latestForProject = savedSessions.find(
      (s) => !s.isGeneralMode && s.projectSlug === slug && Array.isArray(s.messages) && s.messages.length > 0
    );

    if (latestForProject) {
      activeSessionRef.current = latestForProject.id;
      setCurrentSessionId(latestForProject.id);
      setMessages(latestForProject.messages);
    } else {
      const freshId = createFreshSessionId();
      activeSessionRef.current = freshId;
      setCurrentSessionId(freshId);
      setMessages([]);
    }
  };

  // Switching to General / New Chat starts a fresh blank chat
  const handleSwitchToGeneralNewChat = () => {
    cancelInFlightRequest();
    setGeneralMode(true);
    setDropdownOpen(false);
    setHistoryOpen(false);
    setInputQuery('');
    const freshId = createFreshSessionId();
    activeSessionRef.current = freshId;
    setCurrentSessionId(freshId);
    setMessages([]);
  };

  // "+ New Chat" starts a fresh blank chat in the active context (General or selected project)
  const handleStartNewChat = () => {
    cancelInFlightRequest();
    const freshId = createFreshSessionId();
    activeSessionRef.current = freshId;
    setCurrentSessionId(freshId);
    setMessages([]);
    setInputQuery('');
    setHistoryOpen(false);
  };

  const saveSessionSnapshot = (
    sessionId,
    nextMsgs,
    firstUserPrompt = '',
    persona = 'general',
    isGen = false,
    proj = null
  ) => {
    if (!Array.isArray(nextMsgs) || nextMsgs.length === 0) return;

    const projTitle = getProjectTitle(proj);
    const scopeLabel = isGen ? 'General' : projTitle || 'Project';
    const projectSlug = isGen ? '' : getProjectSlug(proj);

    setSavedSessions((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === sessionId);
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      let nextList;
      if (existingIdx >= 0) {
        const existing = prev[existingIdx];
        const updatedItem = {
          ...existing,
          title:
            existing.title && !existing.title.startsWith('Chat ')
              ? existing.title
              : makeSessionTitle(firstUserPrompt || existing.title, prev.length),
          updatedAt: nowLabel,
          persona,
          isGeneralMode: Boolean(isGen),
          projectSlug: existing.projectSlug || projectSlug,
          scopeLabel: existing.scopeLabel || scopeLabel,
          messages: nextMsgs
        };
        nextList = [updatedItem, ...prev.filter((_, i) => i !== existingIdx)];
      } else {
        const newItem = {
          id: sessionId,
          title: makeSessionTitle(firstUserPrompt, prev.length + 1),
          updatedAt: nowLabel,
          persona,
          isGeneralMode: Boolean(isGen),
          projectSlug,
          scopeLabel,
          messages: nextMsgs
        };
        nextList = [newItem, ...prev];
      }

      const capped = nextList.slice(0, 50);
      try {
        localStorage.setItem(commonHistoryKey, JSON.stringify(capped));
      } catch {
        // ignore storage quota errors
      }
      return capped;
    });
  };

  const handleLoadPastSession = (session) => {
    if (!session) return;
    cancelInFlightRequest();

    if (session.isGeneralMode) {
      setGeneralMode(true);
    } else if (session.projectSlug) {
      setGeneralMode(false);
      const matched = projects.find((p) => getProjectSlug(p) === session.projectSlug);
      if (matched) {
        setCurrentProject(matched);
      }
    }

    activeSessionRef.current = session.id;
    setCurrentSessionId(session.id);
    setMessages(Array.isArray(session.messages) ? session.messages : []);
    if (session.persona && PERSONAS.some((p) => p.id === session.persona)) {
      setSelectedPersona(session.persona);
    }
    setHistoryOpen(false);
  };

  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation();
    setSavedSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      try {
        localStorage.setItem(commonHistoryKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (currentSessionId === sessionId) {
      handleStartNewChat();
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (historyRef.current && !historyRef.current.contains(event.target)) {
        setHistoryOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const localList = readLocalProjects(propProjects);
    if (localList.length > 0) {
      setProjects(localList);
    }
  }, [propProjects]);

  useEffect(() => {
    if (user?.email) {
      axios
        .get(`${API_BASE}/api/user/history?email=${encodeURIComponent(user.email)}`)
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          if (list.length > 0) {
            setProjects(list);
            setCurrentProject((prev) => prev || list[0]);
          }
        })
        .catch(() => {});
    }
  }, [user?.email]);

  useEffect(() => {
    if (activeBlueprint && !currentProject) {
      setCurrentProject(activeBlueprint);
    } else if (projects.length > 0 && !currentProject) {
      setCurrentProject(projects[0]);
    }
  }, [activeBlueprint, projects, currentProject]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const executeSend = async (queryText) => {
    const userMsg = String(queryText || '').trim();
    if (!userMsg || loading) return;

    const isGeneralThread = generalMode;
    const threadProject = currentProject;
    const reqSessionId = activeSessionRef.current;
    const reqPersona = selectedPersona;

    setInputQuery('');

    const nextWithUser = [...messages, { sender: 'user', text: userMsg, persona: reqPersona }];
    setMessages(nextWithUser);
    saveSessionSnapshot(
      reqSessionId,
      nextWithUser,
      userMsg,
      reqPersona,
      isGeneralThread,
      threadProject
    );

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setLoading(true);

    const selectedProjName = getProjectTitle(threadProject) || 'Selected Capstone Project';
    const projName = isGeneralThread ? 'General Chat Assistant' : selectedProjName;

    const projContext = isGeneralThread
      ? 'Scope: General open-ended chatbot. Answer questions about any project, suggest project ideas, and give practical engineering guidance.'
      : `
STRICT PROJECT LOCK: Answer ONLY for the selected project "${selectedProjName}". Do NOT give generic templates or ideas from unrelated projects.
- Project Name: ${selectedProjName}
- Domain: ${threadProject?.project_details?.domain || threadProject?.domain || 'Engineering'}
- Problem Statement: ${
          threadProject?.project_details?.problem_statement ||
          threadProject?.problem_statement ||
          threadProject?.summary ||
          'Not specified'
        }
- Scope & Objectives: ${threadProject?.scope_definition || 'Not specified'}
- Architecture & Stack: ${threadProject?.technology_stack || threadProject?.preferred_tech || 'Not specified'}
- Evaluation / Timeline: ${threadProject?.timeline_milestones || threadProject?.idea_evaluation || 'Not specified'}
`.trim();

    const finalQuery = isGeneralThread ? userMsg : `[Project: ${selectedProjName}] ${userMsg}`;

    try {
      const res = await axios.post(
        `${API_BASE}/api/mentor/chat`,
        {
          project_name: projName,
          context: projContext,
          query: finalQuery,
          mode: reqPersona
        },
        {
          timeout: 120000,
          signal: controller.signal
        }
      );

      const data = res.data || {};
      const replyText =
        data.reply ||
        data.response ||
        data.answer ||
        data.message ||
        data.text ||
        (typeof data === 'string' ? data : '') ||
        'The AI Mentor returned an empty response. Please try asking again.';

      const botMsg = { sender: 'bot', text: String(replyText), persona: reqPersona };

      if (activeSessionRef.current === reqSessionId) {
        setMessages((prev) => {
          const updated = [...prev, botMsg];
          saveSessionSnapshot(
            reqSessionId,
            updated,
            userMsg,
            reqPersona,
            isGeneralThread,
            threadProject
          );
          return updated;
        });
      }
    } catch (err) {
      if (axios.isCancel(err) || err?.name === 'CanceledError') {
        return;
      }
      console.error('AI Mentor chat error:', {
        message: err?.message,
        code: err?.code,
        status: err?.response?.status
      });
      const isTimeout = err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT';
      const backendDetail = err?.response?.data?.detail;
      const status = err?.response?.status;
      let errText;

      if (isTimeout) {
        errText = 'AI Mentor request timed out after 120 seconds. Please try again.';
      } else if (backendDetail) {
        errText = `Backend error: ${typeof backendDetail === 'string' ? backendDetail : JSON.stringify(backendDetail)}`;
      } else if (status) {
        errText = `AI Mentor API returned HTTP ${status}. Please try again.`;
      } else {
        errText = `AI Mentor network error: ${err?.message || 'Unknown error'}. Please check backend connectivity or CORS configuration.`;
      }

      if (activeSessionRef.current === reqSessionId) {
        setMessages((prev) => {
          const updated = [...prev, { sender: 'bot', text: errText, persona: reqPersona }];
          saveSessionSnapshot(
            reqSessionId,
            updated,
            userMsg,
            reqPersona,
            isGeneralThread,
            threadProject
          );
          return updated;
        });
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!inputQuery.trim() || loading) return;
    executeSend(inputQuery.trim());
  };

  const activeQuickPrompts = useMemo(
    () => getQuickPromptsForMode(selectedPersona, generalMode, currentName),
    [selectedPersona, generalMode, currentName]
  );

  return (
    <div className="p-3 sm:p-6 flex flex-col items-center justify-center min-h-full text-slate-900 dark:text-slate-100 transition-colors">
      <div className="h-[calc(100vh-3rem)] flex flex-col overflow-hidden max-w-6xl mx-auto w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xs transition-colors">
        {/* 1. FIXED TOP HEADER */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center font-black shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                  AI Mentor &amp; Project Chatbot
                </h2>
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wider shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              </div>
            </div>
          </div>

          {/* New Chat + Common History + Project Selector + Clear */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
            <button
              type="button"
              onClick={handleStartNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Chat</span>
            </button>

            <div className="relative" ref={historyRef}>
              <button
                type="button"
                onClick={() => setHistoryOpen(!historyOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0"
              >
                <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>History ({savedSessions.length})</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    historyOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {historyOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-1.5 space-y-1 max-h-64 overflow-y-auto">
                  <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    All Saved Chats ({savedSessions.length})
                  </div>
                  {savedSessions.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-slate-400 text-center">
                      No saved chats yet. Start typing below.
                    </div>
                  ) : (
                    savedSessions.map((session) => {
                      const isCurrent = session.id === currentSessionId && messages.length > 0;
                      return (
                        <div
                          key={session.id}
                          onClick={() => handleLoadPastSession(session)}
                          className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                            isCurrent
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate">{session.title}</div>
                            <div className="text-[10px] text-slate-400 font-medium truncate">
                              {session.scopeLabel ? `${session.scopeLabel} • ` : ''}
                              {session.updatedAt || 'Saved'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSession(e, session.id)}
                            title="Delete chat"
                            aria-label={`Delete ${session.title}`}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="relative min-w-0" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-xs font-bold text-slate-800 dark:text-slate-200 transition-all cursor-pointer max-w-full"
              >
                <span className="truncate max-w-[150px] sm:max-w-[190px] font-black text-slate-900 dark:text-white">
                  {currentName}
                </span>
                <span className="hidden sm:inline-block max-w-[130px] truncate px-2 py-0.5 rounded bg-blue-100/80 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 text-[10px] uppercase font-black shrink-0">
                  {currentDomain}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-1.5 space-y-1 max-h-64 overflow-y-auto">
                  <button
                    type="button"
                    onClick={handleSwitchToGeneralNewChat}
                    className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                      generalMode
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">New Chat / General</span>
                    </span>
                    {generalMode && (
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 stroke-[3]" />
                    )}
                  </button>

                  {projects.map((proj, idx) => {
                    const pName = getProjectTitle(proj) || `Project ${idx + 1}`;
                    const isSel =
                      !generalMode && getProjectSlug(currentProject) === getProjectSlug(proj);
                    return (
                      <button
                        key={proj.id || proj._id || idx}
                        type="button"
                        onClick={() => handleSelectProject(proj)}
                        className={`w-full p-2.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                          isSel
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate flex-1 text-left">{pName}</span>
                        {isSel && (
                          <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 stroke-[3]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleStartNewChat}
              title="Clear Current Chat"
              aria-label="Clear Current Chat"
              className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-all cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. PERSONA SELECTOR TOOLBAR */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mr-1">
            Mentor Mode:
          </span>
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            const active = selectedPersona === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPersona(p.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs font-black'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    active ? 'text-white' : 'text-blue-600 dark:text-blue-400'
                  }`}
                />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3. MIDDLE CHAT SCROLL AREA */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 && !loading ? (
            <div className="h-full min-h-[240px]" />
          ) : (
            messages.map((msg, index) => {
              const isUser = msg.sender === 'user' || msg.role === 'user';
              const textContent = msg.text || msg.content || '';
              return (
                <div
                  key={index}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs shadow-xs ${
                      isUser
                        ? 'bg-slate-900 dark:bg-slate-800 text-white'
                        : 'bg-blue-600 text-white shadow-blue-500/20'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 stroke-[2.5]" />}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-tr-xs font-medium'
                        : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-xs shadow-2xs'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{textContent}</p>
                    ) : (
                      <ReactMarkdown
                        components={{
                          p: ({ node, ...props }) => (
                            <p className="mb-2.5 last:mb-0 leading-relaxed" {...props} />
                          ),
                          strong: ({ node, ...props }) => (
                            <strong className="font-bold text-slate-950 dark:text-white" {...props} />
                          ),
                          ul: ({ node, ...props }) => (
                            <ul className="list-disc list-outside ml-5 mb-3 space-y-1.5" {...props} />
                          ),
                          ol: ({ node, ...props }) => (
                            <ol
                              className="list-decimal list-outside ml-5 mb-3 space-y-1.5"
                              {...props}
                            />
                          ),
                          li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                          code: ({ node, inline, className, children, ...props }) => {
                            const match = /language-(\w+)/.exec(className || '');
                            if (!inline && match) {
                              return (
                                <pre className="my-2.5 rounded-xl bg-slate-950 text-slate-100 p-3 font-mono text-xs overflow-x-auto border border-slate-800">
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                </pre>
                              );
                            }
                            return (
                              <code
                                className="bg-slate-200/80 dark:bg-slate-700 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded font-mono text-xs font-bold"
                                {...props}
                              >
                                {children}
                              </code>
                            );
                          },
                          pre: ({ node, children, ...props }) => <>{children}</>
                        }}
                      >
                        {textContent}
                      </ReactMarkdown>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-xs animate-pulse">
                <Bot className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-xs p-4 flex items-center gap-3 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]" />
                </div>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  Consulting {PERSONAS.find((p) => p.id === selectedPersona)?.label}...
                </span>
                <button
                  type="button"
                  onClick={cancelInFlightRequest}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200/80 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 4. QUICK PROMPT CHIPS (DYNAMIC PER MENTOR MODE) */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/60 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Quick Prompts:
          </span>
          {activeQuickPrompts.map((qp, idx) => (
            <button
              key={`${selectedPersona}-${idx}`}
              type="button"
              disabled={loading}
              onClick={() => executeSend(qp.prompt)}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            >
              {qp.label}
            </button>
          ))}
        </div>

        {/* 5. BOTTOM INPUT BAR */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <form onSubmit={handleSendMessage} className="relative flex items-center">
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                generalMode
                  ? 'Ask for project ideas, project guidance, or any random question...'
                  : `Ask strictly about "${currentName}"...`
              }
              className="w-full pl-5 pr-14 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-500 rounded-2xl text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900/40 transition-all"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || loading}
              className="absolute right-2.5 p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}