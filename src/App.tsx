import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BarChart3,
  CalendarDays,
  CalendarHeart,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lightbulb,
  LogIn,
  LogOut,
  MailCheck,
  Menu,
  Pencil,
  Plus,
  Settings,
  Table2,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  getStandaloneUrl,
  handleFirestoreError,
  isEmbeddedIframe,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { createDefaultSettings, createDemoBundle } from './defaults';
import type {
  ActiveTab,
  ApprovalStatus,
  BrainDumpIdea,
  CalendarSettings,
  ContentPost,
  ImportantDate,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from './types';
import { ReportView } from './components/ReportView';
import { ScheduleView } from './components/ScheduleView';
import { Calendar12WeeksView } from './components/Calendar12WeeksView';
import { SpecificPostView } from './components/SpecificPostView';
import { ImportantDatesView } from './components/ImportantDatesView';
import { BrainDumpView } from './components/BrainDumpView';
import { SettingsView } from './components/SettingsView';
import { PostModal, type PostFormValues } from './components/PostModal';

const TAB_META: Record<ActiveTab, { title: string; subtitle: string }> = {
  report: {
    title: 'Laporan & Ringkasan Kepala',
    subtitle: 'Statistik publikasi, distribusi konten, dan persetujuan Kepala',
  },
  schedule: {
    title: 'Jadwal Konten',
    subtitle: 'Tabel perencanaan produksi konten sosial media tim',
  },
  calendar: {
    title: 'Kalender 12 Minggu',
    subtitle: 'Tampilan visual mingguan konten & tanggal penting',
  },
  detail: {
    title: 'Detail Postingan (Specific Post View)',
    subtitle: 'Teks Copy/Paste siap unggah, ceklis, dan panel review Kepala',
  },
  dates: {
    title: 'Tanggal Penting (Other Important Dates)',
    subtitle: 'Agenda acara lembaga dan hari besar yang terhubung ke kalender',
  },
  braindump: {
    title: 'Idea Brain Dump',
    subtitle: 'Bank ide konten beserta tautan inspirasi siap dijadwalkan',
  },
  settings: {
    title: 'Pengaturan & Tim Kerja',
    subtitle: 'Konfigurasi pilar, format, goal, status, label kolom, dan anggota tim',
  },
};

function makePersonalWorkspaceId(uid: string): string {
  return `ws_${uid}`;
}

export const App: React.FC = () => {
  const demoBundle = useMemo(() => createDemoBundle(), []);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsExternalSignIn, setNeedsExternalSignIn] = useState(false);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<WorkspaceInvite[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<WorkspaceInvite[]>([]);

  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [importantDates, setImportantDates] = useState<ImportantDate[]>([]);
  const [ideas, setIdeas] = useState<BrainDumpIdea[]>([]);
  const [localCalendarOverrides, setLocalCalendarOverrides] = useState<{
    calendarStartDate?: string;
    highlightDate?: string;
    addExtraLineSpace?: boolean;
  }>({});

  const [activeTab, setActiveTab] = useState<ActiveTab>('report');
  const [viewModeRole, setViewModeRole] = useState<WorkspaceRole>('kepala');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<ContentPost | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>(
    undefined
  );

  const [editingMainGoal, setEditingMainGoal] = useState(false);
  const [mainGoalDraft, setMainGoalDraft] = useState('');

  const [toast, setToast] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);
  const provisioningRef = useRef<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Create default workspace for first-time authenticated user
  const ensurePersonalWorkspace = async (u: User): Promise<string> => {
    try {
      const existingSnap = await getDocs(
        query(
          collection(db, 'workspaces'),
          where('memberUids', 'array-contains', u.uid)
        )
      );
      if (!existingSnap.empty) {
        return existingSnap.docs[0].id;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'workspaces');
    }

    const wsId = makePersonalWorkspaceId(u.uid);
    const wsRef = doc(db, 'workspaces', wsId);

    const now = new Date().toISOString();
    const displayName = u.displayName || u.email?.split('@')[0] || 'Pengguna';
    const payload = {
      name: 'MEDIA DIGITAL — Laporan Konten',
      institutionName: 'Tim Media Digital',
      mainGoal:
        'Meningkatkan konsistensi publikasi, dokumentasi prestasi, dan transparansi laporan kepada Kepala.',
      ownerId: u.uid,
      ownerName: displayName,
      memberUids: [u.uid],
      kepalaUids: [u.uid],
      settings: createDefaultSettings(),
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(wsRef, payload);
      await setDoc(doc(db, 'workspaces', wsId, 'members', u.uid), {
        uid: u.uid,
        displayName,
        role: 'kepala' as WorkspaceRole,
        joinedAt: now,
      });
      return wsId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${wsId}`);
    }
  };

  // Auth listener & top-level workspace/invite subscriptions
  useEffect(() => {
    let unsubWorkspaces: Unsubscribe | null = null;
    let unsubIncoming: Unsubscribe | null = null;
    let unsubOutgoing: Unsubscribe | null = null;

    const cleanupTop = () => {
      unsubWorkspaces?.();
      unsubIncoming?.();
      unsubOutgoing?.();
      unsubWorkspaces = null;
      unsubIncoming = null;
      unsubOutgoing = null;
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      cleanupTop();
      setUser(currentUser);
      setAuthLoading(false);
      setAppError(null);

      if (!currentUser) {
        setWorkspaces([]);
        setActiveWorkspaceId(null);
        setMembers([]);
        setIncomingInvites([]);
        setOutgoingInvites([]);
        setPosts([]);
        setImportantDates([]);
        setIdeas([]);
        provisioningRef.current = null;
        return;
      }

      const wsQuery = query(
        collection(db, 'workspaces'),
        where('memberUids', 'array-contains', currentUser.uid)
      );

      unsubWorkspaces = onSnapshot(
        wsQuery,
        (snap) => {
          const list: Workspace[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Workspace, 'id'>),
          }));
          list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          setWorkspaces(list);

          if (list.length === 0 && provisioningRef.current !== currentUser.uid) {
            provisioningRef.current = currentUser.uid;
            void ensurePersonalWorkspace(currentUser)
              .then((wsId) => {
                setActiveWorkspaceId(wsId);
              })
              .catch((err) => {
                setAppError(
                  err instanceof Error ? err.message : 'Gagal menyiapkan ruang kerja.'
                );
              });
          } else if (list.length > 0) {
            setActiveWorkspaceId((prev) =>
              prev && list.some((w) => w.id === prev) ? prev : list[0].id
            );
          }
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'workspaces');
          } catch (formatted) {
            setAppError(
              formatted instanceof Error ? formatted.message : String(formatted)
            );
          }
        }
      );

      const userEmail = (currentUser.email || '').toLowerCase();
      if (userEmail && currentUser.emailVerified) {
        const incomingQuery = query(
          collection(db, 'workspaceInvites'),
          where('inviteeEmail', '==', userEmail)
        );
        unsubIncoming = onSnapshot(
          incomingQuery,
          (snap) => {
            setIncomingInvites(
              snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<WorkspaceInvite, 'id'>),
              }))
            );
          },
          (err) => {
            try {
              handleFirestoreError(err, OperationType.LIST, 'workspaceInvites');
            } catch (formatted) {
              setAppError(
                formatted instanceof Error ? formatted.message : String(formatted)
              );
            }
          }
        );
      }

      const outgoingQuery = query(
        collection(db, 'workspaceInvites'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubOutgoing = onSnapshot(
        outgoingQuery,
        (snap) => {
          setOutgoingInvites(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WorkspaceInvite, 'id'>),
            }))
          );
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, 'workspaceInvites');
          } catch (formatted) {
            setAppError(
              formatted instanceof Error ? formatted.message : String(formatted)
            );
          }
        }
      );
    });

    return () => {
      cleanupTop();
      unsubAuth();
    };
  }, []);

  // Subcollection listeners scoped to active authenticated workspace
  useEffect(() => {
    if (!user || !activeWorkspaceId) return;

    const postsPath = `workspaces/${activeWorkspaceId}/posts`;
    const datesPath = `workspaces/${activeWorkspaceId}/importantDates`;
    const ideasPath = `workspaces/${activeWorkspaceId}/ideas`;

    const unsubPosts = onSnapshot(
      collection(db, 'workspaces', activeWorkspaceId, 'posts'),
      (snap) => {
        const rows: ContentPost[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ContentPost, 'id'>),
        }));
        rows.sort((a, b) => a.postNumber - b.postNumber);
        setPosts(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, postsPath);
        } catch (formatted) {
          setAppError(
            formatted instanceof Error ? formatted.message : String(formatted)
          );
        }
      }
    );

    const unsubDates = onSnapshot(
      collection(db, 'workspaces', activeWorkspaceId, 'importantDates'),
      (snap) => {
        const rows: ImportantDate[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ImportantDate, 'id'>),
        }));
        rows.sort((a, b) =>
          `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
        );
        setImportantDates(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, datesPath);
        } catch (formatted) {
          setAppError(
            formatted instanceof Error ? formatted.message : String(formatted)
          );
        }
      }
    );

    const unsubIdeas = onSnapshot(
      collection(db, 'workspaces', activeWorkspaceId, 'ideas'),
      (snap) => {
        const rows: BrainDumpIdea[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BrainDumpIdea, 'id'>),
        }));
        rows.sort((a, b) => a.ideaNumber - b.ideaNumber);
        setIdeas(rows);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, ideasPath);
        } catch (formatted) {
          setAppError(
            formatted instanceof Error ? formatted.message : String(formatted)
          );
        }
      }
    );

    const membersPath = `workspaces/${activeWorkspaceId}/members`;
    const unsubMembers = onSnapshot(
      collection(db, 'workspaces', activeWorkspaceId, 'members'),
      (snap) => {
        setMembers(
          snap.docs.map((d) => ({
            ...(d.data() as WorkspaceMember),
          }))
        );
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, membersPath);
        } catch (formatted) {
          setAppError(
            formatted instanceof Error ? formatted.message : String(formatted)
          );
        }
      }
    );

    return () => {
      unsubPosts();
      unsubDates();
      unsubIdeas();
      unsubMembers();
    };
  }, [user, activeWorkspaceId]);

  const rawWorkspace = useMemo(() => {
    if (!user) return demoBundle.workspace;
    return (
      workspaces.find((w) => w.id === activeWorkspaceId) ||
      workspaces[0] ||
      demoBundle.workspace
    );
  }, [user, workspaces, activeWorkspaceId, demoBundle.workspace]);

  const effectiveWorkspace: Workspace = useMemo(() => {
    if (Object.keys(localCalendarOverrides).length === 0) return rawWorkspace;
    return {
      ...rawWorkspace,
      settings: {
        ...rawWorkspace.settings,
        ...localCalendarOverrides,
      },
    };
  }, [rawWorkspace, localCalendarOverrides]);

  const displayMembers = user ? members : demoBundle.members;
  const displayPosts = user ? posts : demoBundle.posts;
  const displayDates = user ? importantDates : demoBundle.importantDates;
  const displayIdeas = user ? ideas : demoBundle.ideas;

  const isWorkspaceOwner =
    !user || effectiveWorkspace.ownerId === user.uid;

  const isRealKepala =
    !user ||
    effectiveWorkspace.ownerId === user.uid ||
    effectiveWorkspace.kepalaUids.includes(user.uid);

  const canApprove = isRealKepala && viewModeRole === 'kepala';

  useEffect(() => {
    if (user && !isRealKepala) {
      setViewModeRole('tim_media');
    }
  }, [user, isRealKepala]);

  const nextPostNumber = useMemo(() => {
    if (displayPosts.length === 0) return 1;
    return Math.max(...displayPosts.map((p) => p.postNumber)) + 1;
  }, [displayPosts]);

  const pendingApprovalCount = useMemo(
    () => displayPosts.filter((p) => p.approvalStatus !== 'DISETUJUI').length,
    [displayPosts]
  );

  const triggerGoogleSignIn = async (): Promise<User | null> => {
    setAuthError(null);
    setNeedsExternalSignIn(false);
    const res = await signInWithGoogle();
    if (res.needsExternalBrowser) {
      setNeedsExternalSignIn(true);
    }
    if (res.errorMessage) {
      setAuthError(res.errorMessage);
    }
    return res.user;
  };

  // Deferred Sign-In on first save/mutation
  const ensureAuthAndWorkspace = async (): Promise<{
    currentUser: User;
    wsId: string;
  } | null> => {
    let currentUser = auth.currentUser;
    if (!currentUser) {
      currentUser = await triggerGoogleSignIn();
      if (!currentUser) return null;
    }

    if (activeWorkspaceId && workspaces.some((w) => w.id === activeWorkspaceId)) {
      return { currentUser, wsId: activeWorkspaceId };
    }

    const wsId = await ensurePersonalWorkspace(currentUser);
    setActiveWorkspaceId(wsId);
    return { currentUser, wsId };
  };

  // CRUD Handlers
  const handleSavePost = async (
    values: PostFormValues,
    editing: ContentPost | null
  ) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;

    const now = new Date().toISOString();
    const actorName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media';
    const isEditingRealDoc =
      Boolean(editing) && !editing!.id.startsWith('demo-');

    if (isEditingRealDoc && editing) {
      const ref = doc(db, 'workspaces', ctx.wsId, 'posts', editing.id);
      const isApproved = editing.approvalStatus === 'DISETUJUI';
      const resetApproval = isApproved && !canApprove;
      const reattributeKepala = isApproved && canApprove;
      const patch: Record<string, unknown> = {
        postNumber: values.postNumber,
        contentPillar: values.contentPillar,
        format: values.format,
        goal: values.goal,
        idea: values.idea,
        date: values.date,
        time: values.time,
        status: values.status,
        caption: values.caption,
        cta: values.cta,
        hashtags: values.hashtags,
        notes: values.notes,
        customText2: values.customText2,
        checks: values.checks,
        updatedByUid: ctx.currentUser.uid,
        updatedByName: actorName,
        updatedAt: now,
      };
      if (resetApproval) {
        patch.approvalStatus = 'MENUNGGU';
        patch.reviewedByUid = '';
        patch.reviewedByName = '';
        patch.reviewedAt = '';
      } else if (reattributeKepala) {
        patch.reviewedByUid = ctx.currentUser.uid;
        patch.reviewedByName = actorName;
        patch.reviewedAt = now;
      }
      try {
        await updateDoc(ref, patch);
        showToast(
          resetApproval
            ? `Konten #${values.postNumber} diperbarui dan menunggu review ulang Kepala.`
            : `Konten #${values.postNumber} diperbarui.`
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, ref.path);
      }
    } else {
      const colRef = collection(db, 'workspaces', ctx.wsId, 'posts');
      try {
        const created = await addDoc(colRef, {
          postNumber: values.postNumber,
          contentPillar: values.contentPillar,
          format: values.format,
          goal: values.goal,
          idea: values.idea,
          date: values.date,
          time: values.time,
          status: values.status,
          caption: values.caption,
          cta: values.cta,
          hashtags: values.hashtags,
          notes: values.notes,
          customText2: values.customText2,
          checks: values.checks,
          approvalStatus: 'MENUNGGU' as ApprovalStatus,
          kepalaNotes: '',
          reviewedByUid: '',
          reviewedByName: '',
          reviewedAt: '',
          createdByUid: ctx.currentUser.uid,
          createdByName: actorName,
          updatedByUid: ctx.currentUser.uid,
          updatedByName: actorName,
          createdAt: now,
          updatedAt: now,
        });
        setSelectedPostId(created.id);
        showToast(`Konten #${values.postNumber} disimpan ke jadwal.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, colRef.path);
      }
    }
  };

  const handleQuickUpdateStatus = async (post: ContentPost, newStatus: string) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    if (post.id.startsWith('demo-')) {
      showToast('Masuk berhasil! Klik "Muat Data Contoh" atau "+ Tambah Konten" untuk mulai mengisi.');
      return;
    }
    const ref = doc(db, 'workspaces', ctx.wsId, 'posts', post.id);
    try {
      await updateDoc(ref, {
        status: newStatus,
        updatedByUid: ctx.currentUser.uid,
        updatedByName:
          ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media',
        updatedAt: new Date().toISOString(),
      });
      showToast(`Status konten #${post.postNumber} → ${newStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, ref.path);
    }
  };

  const handleTogglePostCheck = async (post: ContentPost, index: number) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    if (post.id.startsWith('demo-')) {
      showToast('Masuk berhasil! Mulai buat atau muat contoh data di ruang kerja Anda.');
      return;
    }
    const nextChecks = [...post.checks] as ContentPost['checks'];
    nextChecks[index] = !nextChecks[index];
    const ref = doc(db, 'workspaces', ctx.wsId, 'posts', post.id);
    try {
      await updateDoc(ref, {
        checks: nextChecks,
        updatedByUid: ctx.currentUser.uid,
        updatedByName:
          ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media',
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, ref.path);
    }
  };

  const handleDeletePost = async (post: ContentPost) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    if (post.id.startsWith('demo-')) return;
    if (!window.confirm(`Hapus konten #${post.postNumber} "${post.idea}"?`)) {
      return;
    }
    const ref = doc(db, 'workspaces', ctx.wsId, 'posts', post.id);
    try {
      await deleteDoc(ref);
      showToast(`Konten #${post.postNumber} dihapus.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, ref.path);
    }
  };

  const handleApprovePost = async (
    post: ContentPost,
    approvalStatus: ApprovalStatus,
    kepalaNotes = '',
    markStatusRevision = false
  ) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    if (post.id.startsWith('demo-')) {
      showToast('Masuk berhasil! Muat data contoh atau tambah konten untuk mereview.');
      return;
    }
    const now = new Date().toISOString();
    const reviewerName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Kepala';
    const ref = doc(db, 'workspaces', ctx.wsId, 'posts', post.id);
    const isResetting = approvalStatus === 'MENUNGGU';
    const patch: Record<string, unknown> = {
      approvalStatus,
      kepalaNotes,
      reviewedByUid: isResetting ? '' : ctx.currentUser.uid,
      reviewedByName: isResetting ? '' : reviewerName,
      reviewedAt: isResetting ? '' : now,
      updatedByUid: ctx.currentUser.uid,
      updatedByName: reviewerName,
      updatedAt: now,
    };
    if (markStatusRevision) {
      patch.status = 'REVISI';
    }
    try {
      await updateDoc(ref, patch);
      showToast(
        approvalStatus === 'DISETUJUI'
          ? `Konten #${post.postNumber} disetujui Kepala.`
          : approvalStatus === 'PERLU_REVISI'
            ? `Catatan revisi dikirim untuk konten #${post.postNumber}.`
            : `Status review konten #${post.postNumber} dikembalikan ke Menunggu.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, ref.path);
    }
  };

  const handleSaveImportantDate = async (
    data: { date: string; time: string; event: string },
    editing?: ImportantDate | null
  ) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const now = new Date().toISOString();
    const actorName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media';

    if (editing && !editing.id.startsWith('demo-')) {
      const ref = doc(
        db,
        'workspaces',
        ctx.wsId,
        'importantDates',
        editing.id
      );
      try {
        await updateDoc(ref, {
          date: data.date,
          time: data.time,
          event: data.event,
          updatedAt: now,
        });
        showToast('Tanggal penting diperbarui.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, ref.path);
      }
    } else {
      const colRef = collection(db, 'workspaces', ctx.wsId, 'importantDates');
      const nextNum =
        importantDates.length > 0
          ? Math.max(...importantDates.map((d) => d.itemNumber)) + 1
          : 1;
      try {
        await addDoc(colRef, {
          itemNumber: nextNum,
          date: data.date,
          time: data.time,
          event: data.event,
          createdByUid: ctx.currentUser.uid,
          createdByName: actorName,
          createdAt: now,
          updatedAt: now,
        });
        showToast('Tanggal penting ditambahkan.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, colRef.path);
      }
    }
  };

  const handleDeleteImportantDate = async (item: ImportantDate) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx || item.id.startsWith('demo-')) return;
    const ref = doc(db, 'workspaces', ctx.wsId, 'importantDates', item.id);
    try {
      await deleteDoc(ref);
      showToast('Tanggal penting dihapus.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, ref.path);
    }
  };

  const handleSaveIdea = async (
    data: {
      contentPillar: string;
      format: string;
      goal: string;
      idea: string;
      linksToInspo: string;
      used: boolean;
    },
    editing?: BrainDumpIdea | null
  ) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const now = new Date().toISOString();
    const actorName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media';

    if (editing && !editing.id.startsWith('demo-')) {
      const ref = doc(db, 'workspaces', ctx.wsId, 'ideas', editing.id);
      try {
        await updateDoc(ref, {
          contentPillar: data.contentPillar,
          format: data.format,
          goal: data.goal,
          idea: data.idea,
          linksToInspo: data.linksToInspo,
          used: data.used,
          updatedAt: now,
        });
        showToast(`Ide #${editing.ideaNumber} diperbarui.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, ref.path);
      }
    } else {
      const colRef = collection(db, 'workspaces', ctx.wsId, 'ideas');
      const nextNum =
        ideas.length > 0
          ? Math.max(...ideas.map((i) => i.ideaNumber)) + 1
          : 1;
      try {
        await addDoc(colRef, {
          ideaNumber: nextNum,
          contentPillar: data.contentPillar,
          format: data.format,
          goal: data.goal,
          idea: data.idea,
          linksToInspo: data.linksToInspo,
          used: false,
          promotedPostId: '',
          createdByUid: ctx.currentUser.uid,
          createdByName: actorName,
          createdAt: now,
          updatedAt: now,
        });
        showToast(`Ide #${nextNum} tersimpan di Brain Dump.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, colRef.path);
      }
    }
  };

  const handleToggleIdeaUsed = async (item: BrainDumpIdea) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx || item.id.startsWith('demo-')) return;
    const ref = doc(db, 'workspaces', ctx.wsId, 'ideas', item.id);
    try {
      await updateDoc(ref, {
        used: !item.used,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, ref.path);
    }
  };

  const handleDeleteIdea = async (item: BrainDumpIdea) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx || item.id.startsWith('demo-')) return;
    const ref = doc(db, 'workspaces', ctx.wsId, 'ideas', item.id);
    try {
      await deleteDoc(ref);
      showToast('Ide dihapus.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, ref.path);
    }
  };

  const handlePromoteIdeaToSchedule = async (item: BrainDumpIdea) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const now = new Date().toISOString();
    const actorName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Tim Media';
    const postCol = collection(db, 'workspaces', ctx.wsId, 'posts');
    const postNum =
      posts.length > 0 ? Math.max(...posts.map((p) => p.postNumber)) + 1 : 1;

    try {
      const created = await addDoc(postCol, {
        postNumber: postNum,
        contentPillar: item.contentPillar,
        format: item.format,
        goal: item.goal,
        idea: item.idea,
        date: new Date().toISOString().slice(0, 10),
        time: '09:00',
        status: 'RENCANA',
        caption: '',
        cta: '',
        hashtags: '',
        notes: item.linksToInspo ? `Referensi: ${item.linksToInspo}` : '',
        customText2: '',
        checks: [false, false, false, false, false, false, false],
        approvalStatus: 'MENUNGGU' as ApprovalStatus,
        kepalaNotes: '',
        reviewedByUid: '',
        reviewedByName: '',
        reviewedAt: '',
        createdByUid: ctx.currentUser.uid,
        createdByName: actorName,
        updatedByUid: ctx.currentUser.uid,
        updatedByName: actorName,
        createdAt: now,
        updatedAt: now,
      });

      if (!item.id.startsWith('demo-')) {
        await updateDoc(doc(db, 'workspaces', ctx.wsId, 'ideas', item.id), {
          used: true,
          promotedPostId: created.id,
          updatedAt: now,
        });
      }

      setSelectedPostId(created.id);
      setActiveTab('schedule');
      showToast(`Ide dipindahkan ke Jadwal Konten sebagai #${postNum}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, postCol.path);
    }
  };

  const handleSaveWorkspaceMeta = async (meta: {
    name: string;
    institutionName: string;
    mainGoal: string;
    settings: CalendarSettings;
  }) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const wsRef = doc(db, 'workspaces', ctx.wsId);
    try {
      await updateDoc(wsRef, {
        name: meta.name,
        institutionName: meta.institutionName,
        mainGoal: meta.mainGoal,
        settings: meta.settings,
        updatedAt: new Date().toISOString(),
      });
      setLocalCalendarOverrides({});
      showToast('Semua pengaturan template & ruang kerja tersimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  const handleUpdateCalendarControls = async (patch: {
    calendarStartDate?: string;
    highlightDate?: string;
    addExtraLineSpace?: boolean;
  }) => {
    setLocalCalendarOverrides((prev) => ({ ...prev, ...patch }));
    if (!user || !activeWorkspaceId || !isWorkspaceOwner) return;
    const wsRef = doc(db, 'workspaces', activeWorkspaceId);
    try {
      await updateDoc(wsRef, {
        settings: {
          ...effectiveWorkspace.settings,
          ...patch,
        },
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  const handleSaveMainGoal = async () => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    if (!isWorkspaceOwner) {
      showToast('Hanya pemilik ruang kerja yang dapat mengubah Main Goal.');
      setEditingMainGoal(false);
      return;
    }
    const wsRef = doc(db, 'workspaces', ctx.wsId);
    try {
      await updateDoc(wsRef, {
        mainGoal: mainGoalDraft.trim(),
        updatedAt: new Date().toISOString(),
      });
      setEditingMainGoal(false);
      showToast('Main Goal diperbarui.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  // Team Invitations & Role Management
  const handleInviteMember = async (email: string, role: WorkspaceRole) => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const normalized = email.trim().toLowerCase();
    if (normalized === (ctx.currentUser.email || '').toLowerCase()) {
      showToast('Anda sudah tergabung sebagai pemilik ruang kerja ini.');
      return;
    }
    const inviteId = `${ctx.wsId}__${normalized}`;
    const invRef = doc(db, 'workspaceInvites', inviteId);
    const ownerName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Pemilik';
    const existing = outgoingInvites.find((inv) => inv.id === inviteId);
    try {
      if (existing) {
        await updateDoc(invRef, {
          workspaceName: effectiveWorkspace.name,
          ownerName,
          role,
        });
        showToast(`Peran undangan untuk ${normalized} diperbarui.`);
      } else {
        await setDoc(invRef, {
          workspaceId: ctx.wsId,
          workspaceName: effectiveWorkspace.name,
          ownerId: ctx.currentUser.uid,
          ownerName,
          inviteeEmail: normalized,
          role,
          createdAt: new Date().toISOString(),
        });
        showToast(`Undangan terkirim ke ${normalized}.`);
      }
    } catch (err) {
      handleFirestoreError(
        err,
        existing ? OperationType.UPDATE : OperationType.CREATE,
        invRef.path
      );
    }
  };

  const handleRevokeInvite = async (invite: WorkspaceInvite) => {
    if (!user) return;
    const invRef = doc(db, 'workspaceInvites', invite.id);
    try {
      await deleteDoc(invRef);
      showToast(`Undangan untuk ${invite.inviteeEmail} dibatalkan.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, invRef.path);
    }
  };

  const handleAcceptInvite = async (invite: WorkspaceInvite) => {
    if (!user) return;
    const wsRef = doc(db, 'workspaces', invite.workspaceId);
    const memberRef = doc(db, 'workspaces', invite.workspaceId, 'members', user.uid);
    const invRef = doc(db, 'workspaceInvites', invite.id);
    const now = new Date().toISOString();
    const displayName = user.displayName || user.email?.split('@')[0] || 'Anggota';
    try {
      const wsPatch: Record<string, unknown> = {
        memberUids: arrayUnion(user.uid),
        updatedAt: now,
      };
      if (invite.role === 'kepala') {
        wsPatch.kepalaUids = arrayUnion(user.uid);
      }
      const batch = writeBatch(db);
      batch.update(wsRef, wsPatch);
      batch.delete(invRef);
      await batch.commit();

      await setDoc(memberRef, {
        uid: user.uid,
        displayName,
        role: invite.role,
        joinedAt: now,
      });
      setActiveWorkspaceId(invite.workspaceId);
      showToast(`Anda bergabung ke ruang kerja "${invite.workspaceName}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  const handleChangeMemberRole = async (uid: string, role: WorkspaceRole) => {
    if (!user || !activeWorkspaceId || !isWorkspaceOwner) return;
    const wsRef = doc(db, 'workspaces', activeWorkspaceId);
    const memberRef = doc(db, 'workspaces', activeWorkspaceId, 'members', uid);
    const nextKepala =
      role === 'kepala'
        ? Array.from(new Set([...effectiveWorkspace.kepalaUids, uid]))
        : effectiveWorkspace.kepalaUids.filter((id) => id !== uid);
    try {
      await updateDoc(wsRef, {
        kepalaUids: nextKepala,
        updatedAt: new Date().toISOString(),
      });
      const existingMember = members.find((m) => m.uid === uid);
      if (existingMember) {
        await updateDoc(memberRef, { role });
      }
      showToast('Peran anggota diperbarui.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  const handleRemoveMember = async (uid: string) => {
    if (!user || !activeWorkspaceId || !isWorkspaceOwner) return;
    const wsRef = doc(db, 'workspaces', activeWorkspaceId);
    const memberRef = doc(db, 'workspaces', activeWorkspaceId, 'members', uid);
    try {
      await updateDoc(wsRef, {
        memberUids: effectiveWorkspace.memberUids.filter((id) => id !== uid),
        kepalaUids: effectiveWorkspace.kepalaUids.filter((id) => id !== uid),
        updatedAt: new Date().toISOString(),
      });
      try {
        await deleteDoc(memberRef);
      } catch {
        // Member record may not exist yet
      }
      showToast('Anggota dihapus dari ruang kerja.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, wsRef.path);
    }
  };

  const handleSeedSampleData = async () => {
    const ctx = await ensureAuthAndWorkspace();
    if (!ctx) return;
    const now = new Date().toISOString();
    const actorName =
      ctx.currentUser.displayName || ctx.currentUser.email || 'Koordinator Media';
    const sample = createDemoBundle();
    const batch = writeBatch(db);

    for (const p of sample.posts) {
      const ref = doc(collection(db, 'workspaces', ctx.wsId, 'posts'));
      const seededApproval: ApprovalStatus = isRealKepala
        ? p.approvalStatus
        : 'MENUNGGU';
      const hasReviewStamp = seededApproval !== 'MENUNGGU';
      batch.set(ref, {
        postNumber: p.postNumber,
        contentPillar: p.contentPillar,
        format: p.format,
        goal: p.goal,
        idea: p.idea,
        date: p.date,
        time: p.time,
        status: p.status,
        caption: p.caption,
        cta: p.cta,
        hashtags: p.hashtags,
        notes: p.notes,
        customText2: p.customText2,
        checks: p.checks,
        approvalStatus: seededApproval,
        kepalaNotes: isRealKepala ? p.kepalaNotes : '',
        reviewedByUid: hasReviewStamp ? ctx.currentUser.uid : '',
        reviewedByName: hasReviewStamp ? actorName : '',
        reviewedAt: hasReviewStamp ? now : '',
        createdByUid: ctx.currentUser.uid,
        createdByName: actorName,
        updatedByUid: ctx.currentUser.uid,
        updatedByName: actorName,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const d of sample.importantDates) {
      const ref = doc(collection(db, 'workspaces', ctx.wsId, 'importantDates'));
      batch.set(ref, {
        itemNumber: d.itemNumber,
        date: d.date,
        time: d.time,
        event: d.event,
        createdByUid: ctx.currentUser.uid,
        createdByName: actorName,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const idea of sample.ideas) {
      const ref = doc(collection(db, 'workspaces', ctx.wsId, 'ideas'));
      batch.set(ref, {
        ideaNumber: idea.ideaNumber,
        contentPillar: idea.contentPillar,
        format: idea.format,
        goal: idea.goal,
        idea: idea.idea,
        linksToInspo: idea.linksToInspo,
        used: idea.used,
        promotedPostId: '',
        createdByUid: ctx.currentUser.uid,
        createdByName: actorName,
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
      showToast('Data contoh lengkap berhasil dimuat ke ruang kerja Anda!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/${ctx.wsId}`);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    if (!text) return;
    void navigator.clipboard
      .writeText(text)
      .then(() => showToast(`${label} berhasil disalin.`))
      .catch(() => showToast('Gagal menyalin otomatis. Silakan salin manual.'));
  };

  const openPostDetail = (postId: string) => {
    setSelectedPostId(postId);
    setActiveTab('detail');
    setMobileNavOpen(false);
  };

  const openNewPostModal = (dateIso?: string) => {
    setEditingPost(null);
    setModalDefaultDate(dateIso);
    setPostModalOpen(true);
  };

  const openEditPostModal = (post: ContentPost) => {
    setEditingPost(post);
    setModalDefaultDate(undefined);
    setPostModalOpen(true);
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    alert?: boolean;
  }> = [
    {
      id: 'report',
      label: 'Laporan Kepala',
      icon: <BarChart3 size={17} />,
      badge: pendingApprovalCount > 0 ? pendingApprovalCount : undefined,
      alert: pendingApprovalCount > 0,
    },
    {
      id: 'schedule',
      label: 'Jadwal Konten',
      icon: <Table2 size={17} />,
      badge: displayPosts.length,
    },
    {
      id: 'calendar',
      label: 'Kalender 12 Minggu',
      icon: <CalendarDays size={17} />,
    },
    {
      id: 'detail',
      label: 'Detail Postingan',
      icon: <FileText size={17} />,
    },
    {
      id: 'dates',
      label: 'Tanggal Penting',
      icon: <CalendarHeart size={17} />,
      badge: displayDates.length,
    },
    {
      id: 'braindump',
      label: 'Idea Brain Dump',
      icon: <Lightbulb size={17} />,
      badge: displayIdeas.filter((i) => !i.used).length,
    },
    {
      id: 'settings',
      label: 'Pengaturan & Tim',
      icon: <Settings size={17} />,
    },
  ];

  const standaloneUrl = getStandaloneUrl();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${mobileNavOpen ? 'open' : ''}`}
        onClick={() => setMobileNavOpen(false)}
      />

      {/* Left Navigation Sidebar */}
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark">MD</div>
          <div className="brand-text">
            <h2>MEDIA DIGITAL</h2>
            <p>Kalender &amp; Laporan Tim</p>
          </div>
        </div>

        {workspaces.length > 1 && (
          <div style={{ padding: '0 6px 12px' }}>
            <label
              className="nav-section-label"
              htmlFor="workspace-switcher"
              style={{ padding: '0 4px 5px', display: 'block' }}
            >
              Ruang Kerja Aktif
            </label>
            <select
              id="workspace-switcher"
              className="select"
              style={{
                background: 'rgba(255,255,255,0.08)',
                borderColor: 'rgba(255,255,255,0.16)',
                color: '#fff',
                fontSize: 12.5,
              }}
              value={effectiveWorkspace.id}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id} style={{ color: '#16241f' }}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="nav-section-label">Menu Utama</div>
        <nav className="nav-list" aria-label="Navigasi Media Digital">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              id={`nav-${item.id}`}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
            >
              <span className="nav-item-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span className={`nav-badge ${item.alert ? 'alert' : ''}`}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="role-pill-box">
            <label>Sudut Pandang Tampilan</label>
            {isRealKepala ? (
              <div className="role-switcher" role="group" aria-label="Pilih peran tampilan">
                <button
                  type="button"
                  className={viewModeRole === 'kepala' ? 'active' : ''}
                  onClick={() => setViewModeRole('kepala')}
                >
                  Kepala
                </button>
                <button
                  type="button"
                  className={viewModeRole === 'tim_media' ? 'active' : ''}
                  onClick={() => setViewModeRole('tim_media')}
                >
                  Tim Media
                </button>
              </div>
            ) : (
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#fff',
                  padding: '4px 6px',
                }}
              >
                Anggota Tim Media
              </div>
            )}
          </div>

          {user ? (
            <div className="user-card">
              <div className="user-avatar">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} />
                ) : (
                  (user.displayName || user.email || 'U')[0].toUpperCase()
                )}
              </div>
              <div className="user-meta">
                <strong>{user.displayName || 'Pengguna'}</strong>
                <span>{user.email}</span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ color: 'rgba(255,255,255,0.75)' }}
                title="Keluar"
                onClick={() => void signOutUser()}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              id="btn-sidebar-signin"
              onClick={() => void triggerGoogleSignIn()}
            >
              <LogIn size={15} />
              Sign in with Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileNavOpen((v) => !v)}
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="topbar-title-group">
              <h1>{TAB_META[activeTab].title}</h1>
              <p className="topbar-subtitle">
                {effectiveWorkspace.institutionName} · {TAB_META[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-primary"
              id="btn-topbar-add-post"
              onClick={() => openNewPostModal()}
            >
              <Plus size={15} />
              Tambah Konten
            </button>

            {!authLoading && !user && (
              <button
                type="button"
                className="btn btn-secondary"
                id="btn-topbar-signin"
                onClick={() => void triggerGoogleSignIn()}
              >
                <LogIn size={15} />
                Sign in with Google
              </button>
            )}
          </div>
        </header>

        <main className="page-body">
          {/* Preview / Sign-in Guidance Banner */}
          {!authLoading && !user && (
            <div className="notice-banner no-print">
              <div className="notice-banner-left">
                <span>
                  <strong>Mode Pratinjau Contoh:</strong> Anda sedang melihat contoh
                  data lengkap sesuai template. Masuk dengan akun Google untuk
                  menyimpan jadwal tim dan laporan secara permanen.
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void triggerGoogleSignIn()}
                >
                  <LogIn size={14} />
                  Sign in with Google
                </button>
                {isEmbeddedIframe() && (
                  <a
                    href={standaloneUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <ExternalLink size={14} />
                    Open in Browser to Sign In
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Auth Error / Embedded Webview Fallback Banner */}
          {(authError || needsExternalSignIn) && (
            <div className="notice-banner warning no-print" role="alert">
              <div className="notice-banner-left">
                <span>{authError}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-rose btn-sm"
                >
                  <ExternalLink size={14} />
                  Open in Browser to Sign In
                </a>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setAuthError(null);
                    setNeedsExternalSignIn(false);
                  }}
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {/* Structured Application Error Banner */}
          {appError && (
            <div className="notice-banner error no-print" role="alert">
              <div className="notice-banner-left">
                <span>Terjadi kendala sinkronisasi data: {appError}</span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setAppError(null)}
              >
                Tutup
              </button>
            </div>
          )}

          {/* Incoming Workspace Invitations */}
          {incomingInvites.length > 0 && (
            <div className="notice-banner no-print">
              <div className="notice-banner-left">
                <MailCheck size={18} color="var(--brand)" />
                <span>
                  Anda diundang ke ruang kerja{' '}
                  <strong>{incomingInvites[0].workspaceName}</strong> oleh{' '}
                  {incomingInvites[0].ownerName} sebagai{' '}
                  <strong>
                    {incomingInvites[0].role === 'kepala'
                      ? 'Kepala'
                      : 'Tim Media'}
                  </strong>
                  .
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleAcceptInvite(incomingInvites[0])}
                >
                  Terima Undangan
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void handleRevokeInvite(incomingInvites[0])}
                >
                  Tolak
                </button>
              </div>
            </div>
          )}

          {/* Main Goal Ribbon (from Page 3 Header) */}
          {(activeTab === 'report' ||
            activeTab === 'schedule' ||
            activeTab === 'calendar') && (
            <div className="main-goal-strip">
              <div className="main-goal-content">
                <span className="main-goal-tag">Main Goal</span>
                {editingMainGoal ? (
                  <div className="main-goal-editor">
                    <input
                      type="text"
                      className="input"
                      maxLength={380}
                      value={mainGoalDraft}
                      onChange={(e) => setMainGoalDraft(e.target.value)}
                      placeholder="Tuliskan target utama media digital bulan/kuartal ini..."
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => void handleSaveMainGoal()}
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditingMainGoal(false)}
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <p className="main-goal-text">
                    {effectiveWorkspace.mainGoal ||
                      'Belum ada Main Goal yang ditetapkan.'}
                  </p>
                )}
              </div>
              {!editingMainGoal && isWorkspaceOwner && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm no-print"
                  onClick={() => {
                    setMainGoalDraft(effectiveWorkspace.mainGoal);
                    setEditingMainGoal(true);
                  }}
                >
                  <Pencil size={13} />
                  Ubah Main Goal
                </button>
              )}
            </div>
          )}

          {/* Active Tab Content */}
          {activeTab === 'report' && (
            <ReportView
              workspace={effectiveWorkspace}
              posts={displayPosts}
              importantDates={displayDates}
              canApprove={canApprove}
              onOpenPostDetail={openPostDetail}
              onQuickApprove={handleApprovePost}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              workspace={effectiveWorkspace}
              posts={displayPosts}
              isSignedIn={Boolean(user)}
              onAddPost={() => openNewPostModal()}
              onEditPost={openEditPostModal}
              onDeletePost={handleDeletePost}
              onOpenDetail={openPostDetail}
              onQuickUpdateStatus={handleQuickUpdateStatus}
              onToggleCheck={handleTogglePostCheck}
              onCopyText={handleCopyText}
              onSeedSampleData={handleSeedSampleData}
            />
          )}

          {activeTab === 'calendar' && (
            <Calendar12WeeksView
              workspace={effectiveWorkspace}
              posts={displayPosts}
              importantDates={displayDates}
              onUpdateCalendarControls={handleUpdateCalendarControls}
              onOpenPostDetail={openPostDetail}
              onAddPostForDate={(isoDate) => openNewPostModal(isoDate)}
            />
          )}

          {activeTab === 'detail' && (
            <SpecificPostView
              workspace={effectiveWorkspace}
              posts={displayPosts}
              selectedPostId={selectedPostId || displayPosts[0]?.id || null}
              canApprove={canApprove}
              onSelectPost={(id) => setSelectedPostId(id)}
              onEditPost={openEditPostModal}
              onToggleCheck={handleTogglePostCheck}
              onApprovePost={handleApprovePost}
              onCopyText={handleCopyText}
            />
          )}

          {activeTab === 'dates' && (
            <ImportantDatesView
              importantDates={displayDates}
              onSaveDate={handleSaveImportantDate}
              onDeleteDate={handleDeleteImportantDate}
            />
          )}

          {activeTab === 'braindump' && (
            <BrainDumpView
              workspace={effectiveWorkspace}
              ideas={displayIdeas}
              onSaveIdea={handleSaveIdea}
              onToggleUsed={handleToggleIdeaUsed}
              onDeleteIdea={handleDeleteIdea}
              onPromoteToSchedule={handlePromoteIdeaToSchedule}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              workspace={effectiveWorkspace}
              members={displayMembers}
              outgoingInvites={outgoingInvites.filter(
                (i) => i.workspaceId === effectiveWorkspace.id
              )}
              isOwner={isWorkspaceOwner}
              onSaveWorkspaceMeta={handleSaveWorkspaceMeta}
              onInviteMember={handleInviteMember}
              onRevokeInvite={handleRevokeInvite}
              onChangeMemberRole={handleChangeMemberRole}
              onRemoveMember={handleRemoveMember}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Post Modal */}
      <PostModal
        open={postModalOpen}
        workspace={effectiveWorkspace}
        editingPost={editingPost}
        defaultDate={modalDefaultDate}
        nextPostNumber={nextPostNumber}
        onClose={() => setPostModalOpen(false)}
        onSubmit={handleSavePost}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} color="#5de4b2" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};

export default App;
