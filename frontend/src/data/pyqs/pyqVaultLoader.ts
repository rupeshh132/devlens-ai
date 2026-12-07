import type { PyqPaper } from '../../components/learn/PyqPaperViewerModal';

type SubjectKey =
  | 'science'
  | 'mathematics'
  | 'social science'
  | 'english'
  | 'hindi'
  | 'physics'
  | 'chemistry'
  | 'biology';

const chunkCache = new Map<string, Promise<PyqPaper[]>>();

function cachedLoad(key: string, loader: () => Promise<PyqPaper[]>): Promise<PyqPaper[]> {
  const existing = chunkCache.get(key);
  if (existing) return existing;
  const promise = loader().catch((err) => {
    chunkCache.delete(key);
    throw err;
  });
  chunkCache.set(key, promise);
  return promise;
}

export function normalizeSubjectKey(subject?: string | null): SubjectKey | 'ALL' {
  const raw = (subject || '').trim().toLowerCase();
  if (!raw || raw === 'all') return 'ALL';
  if (raw.includes('botany') || raw.includes('zoology') || raw.includes('bio')) return 'biology';
  if (raw.includes('phys')) return 'physics';
  if (raw.includes('chem')) return 'chemistry';
  if (raw.includes('math')) return 'mathematics';
  if (raw.includes('social') || raw === 'sst') return 'social science';
  if (raw.includes('sci')) return 'science';
  if (raw.includes('eng')) return 'english';
  if (raw.includes('hindi')) return 'hindi';
  return 'ALL';
}

const CLASS_9_SUBJECT_LOADERS: Record<'science' | 'mathematics' | 'social science' | 'english' | 'hindi', () => Promise<PyqPaper[]>> = {
  science: () =>
    cachedLoad('c9:sci', async () => {
      const [m0, m0b, m1, m2, m3, m4] = await Promise.all([
        import('./class9_sci'),
        import('./class9_sci_set2'),
        import('./class9/science/sci_batch1_cbse'),
        import('./class9/science/sci_batch2_kvs'),
        import('./class9/science/sci_batch3_oswal'),
        import('./class9/science/sci_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_9_SCI_PAPERS,
        ...m0b.CLASS_9_SCI_SET2_PAPERS,
        ...m1.CLASS_9_SCI_BATCH1_PAPERS,
        ...m2.CLASS_9_SCI_BATCH2_PAPERS,
        ...m3.CLASS_9_SCI_BATCH3_PAPERS,
        ...m4.CLASS_9_SCI_BATCH4_PAPERS,
      ];
    }),
  mathematics: () =>
    cachedLoad('c9:math', async () => {
      const [m0, m0b, m1, m2, m3, m4] = await Promise.all([
        import('./class9_math'),
        import('./class9_math_set2'),
        import('./class9/math/math_batch1_cbse'),
        import('./class9/math/math_batch2_kvs'),
        import('./class9/math/math_batch3_oswal'),
        import('./class9/math/math_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_9_MATH_PAPERS,
        ...m0b.CLASS_9_MATH_SET2_PAPERS,
        ...m1.CLASS_9_MATH_BATCH1_PAPERS,
        ...m2.CLASS_9_MATH_BATCH2_PAPERS,
        ...m3.CLASS_9_MATH_BATCH3_PAPERS,
        ...m4.CLASS_9_MATH_BATCH4_PAPERS,
      ];
    }),
  'social science': () =>
    cachedLoad('c9:sst', async () => {
      const [m0, m0b, m1, m2, m3, m4] = await Promise.all([
        import('./class9_sst'),
        import('./class9_sst_set2'),
        import('./class9/sst/sst_batch1_cbse'),
        import('./class9/sst/sst_batch2_kvs'),
        import('./class9/sst/sst_batch3_oswal'),
        import('./class9/sst/sst_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_9_SST_PAPERS,
        ...m0b.CLASS_9_SST_SET2_PAPERS,
        ...m1.CLASS_9_SST_BATCH1_PAPERS,
        ...m2.CLASS_9_SST_BATCH2_PAPERS,
        ...m3.CLASS_9_SST_BATCH3_PAPERS,
        ...m4.CLASS_9_SST_BATCH4_PAPERS,
      ];
    }),
  english: () =>
    cachedLoad('c9:eng', async () => {
      const [m0, m0b, m0c, m1, m2, m3, m4] = await Promise.all([
        import('./class9_eng'),
        import('./class9_eng_set2'),
        import('./class9_eng_comm'),
        import('./class9/english/eng_batch1_cbse'),
        import('./class9/english/eng_batch2_kvs'),
        import('./class9/english/eng_batch3_oswal'),
        import('./class9/english/eng_batch4_comm'),
      ]);
      return [
        ...m0.CLASS_9_ENG_PAPERS,
        ...m0b.CLASS_9_ENG_SET2_PAPERS,
        ...m0c.CLASS_9_ENG_COMM_PAPERS,
        ...m1.CLASS_9_ENG_BATCH1_PAPERS,
        ...m2.CLASS_9_ENG_BATCH2_PAPERS,
        ...m3.CLASS_9_ENG_BATCH3_PAPERS,
        ...m4.CLASS_9_ENG_BATCH4_PAPERS,
      ];
    }),
  hindi: () =>
    cachedLoad('c9:hindi', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class9/hindi/hindi_batch1_cbse'),
        import('./class9/hindi/hindi_batch2_kvs'),
        import('./class9/hindi/hindi_batch3_oswal'),
        import('./class9/hindi/hindi_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_9_HINDI_BATCH1_PAPERS,
        ...m2.CLASS_9_HINDI_BATCH2_PAPERS,
        ...m3.CLASS_9_HINDI_BATCH3_PAPERS,
        ...m4.CLASS_9_HINDI_BATCH4_PAPERS,
      ];
    }),
};

const CLASS_10_SUBJECT_LOADERS: Record<'science' | 'mathematics' | 'social science' | 'english' | 'hindi', () => Promise<PyqPaper[]>> = {
  science: () =>
    cachedLoad('c10:sci', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class10_sci'),
        import('./class10/science/sci_batch1_cbse'),
        import('./class10/science/sci_batch2_kvs'),
        import('./class10/science/sci_batch3_oswal'),
        import('./class10/science/sci_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_10_SCI_PAPERS,
        ...m1.CLASS_10_SCI_BATCH1_PAPERS,
        ...m2.CLASS_10_SCI_BATCH2_PAPERS,
        ...m3.CLASS_10_SCI_BATCH3_PAPERS,
        ...m4.CLASS_10_SCI_BATCH4_PAPERS,
      ];
    }),
  mathematics: () =>
    cachedLoad('c10:math', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class10_math'),
        import('./class10/math/math_batch1_cbse'),
        import('./class10/math/math_batch2_kvs'),
        import('./class10/math/math_batch3_oswal'),
        import('./class10/math/math_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_10_MATH_PAPERS,
        ...m1.CLASS_10_MATH_BATCH1_PAPERS,
        ...m2.CLASS_10_MATH_BATCH2_PAPERS,
        ...m3.CLASS_10_MATH_BATCH3_PAPERS,
        ...m4.CLASS_10_MATH_BATCH4_PAPERS,
      ];
    }),
  'social science': () =>
    cachedLoad('c10:sst', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class10_sst'),
        import('./class10/sst/sst_batch1_cbse'),
        import('./class10/sst/sst_batch2_kvs'),
        import('./class10/sst/sst_batch3_oswal'),
        import('./class10/sst/sst_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_10_SST_PAPERS,
        ...m1.CLASS_10_SST_BATCH1_PAPERS,
        ...m2.CLASS_10_SST_BATCH2_PAPERS,
        ...m3.CLASS_10_SST_BATCH3_PAPERS,
        ...m4.CLASS_10_SST_BATCH4_PAPERS,
      ];
    }),
  english: () =>
    cachedLoad('c10:eng', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class10/english/eng_batch1_cbse'),
        import('./class10/english/eng_batch2_kvs'),
        import('./class10/english/eng_batch3_oswal'),
        import('./class10/english/eng_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_10_ENG_BATCH1_PAPERS,
        ...m2.CLASS_10_ENG_BATCH2_PAPERS,
        ...m3.CLASS_10_ENG_BATCH3_PAPERS,
        ...m4.CLASS_10_ENG_BATCH4_PAPERS,
      ];
    }),
  hindi: () =>
    cachedLoad('c10:hindi', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class10/hindi/hindi_batch1_cbse'),
        import('./class10/hindi/hindi_batch2_kvs'),
        import('./class10/hindi/hindi_batch3_oswal'),
        import('./class10/hindi/hindi_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_10_HINDI_BATCH1_PAPERS,
        ...m2.CLASS_10_HINDI_BATCH2_PAPERS,
        ...m3.CLASS_10_HINDI_BATCH3_PAPERS,
        ...m4.CLASS_10_HINDI_BATCH4_PAPERS,
      ];
    }),
};

const CLASS_11_SUBJECT_LOADERS: Record<'physics' | 'chemistry' | 'biology' | 'mathematics' | 'english', () => Promise<PyqPaper[]>> = {
  physics: () =>
    cachedLoad('c11:phy', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class11_phy'),
        import('./class11/physics/phy_batch1_cbse'),
        import('./class11/physics/phy_batch2_kvs'),
        import('./class11/physics/phy_batch3_oswal'),
        import('./class11/physics/phy_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_11_PHY_PAPERS,
        ...m1.CLASS_11_PHY_BATCH1_PAPERS,
        ...m2.CLASS_11_PHY_BATCH2_PAPERS,
        ...m3.CLASS_11_PHY_BATCH3_PAPERS,
        ...m4.CLASS_11_PHY_BATCH4_PAPERS,
      ];
    }),
  chemistry: () =>
    cachedLoad('c11:chem', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class11_chem'),
        import('./class11/chemistry/chem_batch1_cbse'),
        import('./class11/chemistry/chem_batch2_kvs'),
        import('./class11/chemistry/chem_batch3_oswal'),
        import('./class11/chemistry/chem_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_11_CHEM_PAPERS,
        ...m1.CLASS_11_CHEM_BATCH1_PAPERS,
        ...m2.CLASS_11_CHEM_BATCH2_PAPERS,
        ...m3.CLASS_11_CHEM_BATCH3_PAPERS,
        ...m4.CLASS_11_CHEM_BATCH4_PAPERS,
      ];
    }),
  biology: () =>
    cachedLoad('c11:bio', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class11/biology/bio_batch1_cbse'),
        import('./class11/biology/bio_batch2_kvs'),
        import('./class11/biology/bio_batch3_oswal'),
        import('./class11/biology/bio_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_11_BIO_BATCH1_PAPERS,
        ...m2.CLASS_11_BIO_BATCH2_PAPERS,
        ...m3.CLASS_11_BIO_BATCH3_PAPERS,
        ...m4.CLASS_11_BIO_BATCH4_PAPERS,
      ];
    }),
  mathematics: () =>
    cachedLoad('c11:math', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class11_math'),
        import('./class11/math/math_batch1_cbse'),
        import('./class11/math/math_batch2_kvs'),
        import('./class11/math/math_batch3_oswal'),
        import('./class11/math/math_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_11_MATH_PAPERS,
        ...m1.CLASS_11_MATH_BATCH1_PAPERS,
        ...m2.CLASS_11_MATH_BATCH2_PAPERS,
        ...m3.CLASS_11_MATH_BATCH3_PAPERS,
        ...m4.CLASS_11_MATH_BATCH4_PAPERS,
      ];
    }),
  english: () =>
    cachedLoad('c11:eng', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class11/english/eng_batch1_cbse'),
        import('./class11/english/eng_batch2_kvs'),
        import('./class11/english/eng_batch3_oswal'),
        import('./class11/english/eng_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_11_ENG_BATCH1_PAPERS,
        ...m2.CLASS_11_ENG_BATCH2_PAPERS,
        ...m3.CLASS_11_ENG_BATCH3_PAPERS,
        ...m4.CLASS_11_ENG_BATCH4_PAPERS,
      ];
    }),
};

const CLASS_12_SUBJECT_LOADERS: Record<'physics' | 'chemistry' | 'biology' | 'mathematics' | 'english', () => Promise<PyqPaper[]>> = {
  physics: () =>
    cachedLoad('c12:phy', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class12_phy'),
        import('./class12/physics/phy_batch1_cbse'),
        import('./class12/physics/phy_batch2_kvs'),
        import('./class12/physics/phy_batch3_oswal'),
        import('./class12/physics/phy_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_12_PHY_PAPERS,
        ...m1.CLASS_12_PHY_BATCH1_PAPERS,
        ...m2.CLASS_12_PHY_BATCH2_PAPERS,
        ...m3.CLASS_12_PHY_BATCH3_PAPERS,
        ...m4.CLASS_12_PHY_BATCH4_PAPERS,
      ];
    }),
  chemistry: () =>
    cachedLoad('c12:chem', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class12_chem'),
        import('./class12/chemistry/chem_batch1_cbse'),
        import('./class12/chemistry/chem_batch2_kvs'),
        import('./class12/chemistry/chem_batch3_oswal'),
        import('./class12/chemistry/chem_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_12_CHEM_PAPERS,
        ...m1.CLASS_12_CHEM_BATCH1_PAPERS,
        ...m2.CLASS_12_CHEM_BATCH2_PAPERS,
        ...m3.CLASS_12_CHEM_BATCH3_PAPERS,
        ...m4.CLASS_12_CHEM_BATCH4_PAPERS,
      ];
    }),
  biology: () =>
    cachedLoad('c12:bio', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class12_bio'),
        import('./class12/biology/bio_batch1_cbse'),
        import('./class12/biology/bio_batch2_kvs'),
        import('./class12/biology/bio_batch3_oswal'),
        import('./class12/biology/bio_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_12_BIO_PAPERS,
        ...m1.CLASS_12_BIO_BATCH1_PAPERS,
        ...m2.CLASS_12_BIO_BATCH2_PAPERS,
        ...m3.CLASS_12_BIO_BATCH3_PAPERS,
        ...m4.CLASS_12_BIO_BATCH4_PAPERS,
      ];
    }),
  mathematics: () =>
    cachedLoad('c12:math', async () => {
      const [m0, m1, m2, m3, m4] = await Promise.all([
        import('./class12_math'),
        import('./class12/math/math_batch1_cbse'),
        import('./class12/math/math_batch2_kvs'),
        import('./class12/math/math_batch3_oswal'),
        import('./class12/math/math_batch4_mocks'),
      ]);
      return [
        ...m0.CLASS_12_MATH_PAPERS,
        ...m1.CLASS_12_MATH_BATCH1_PAPERS,
        ...m2.CLASS_12_MATH_BATCH2_PAPERS,
        ...m3.CLASS_12_MATH_BATCH3_PAPERS,
        ...m4.CLASS_12_MATH_BATCH4_PAPERS,
      ];
    }),
  english: () =>
    cachedLoad('c12:eng', async () => {
      const [m1, m2, m3, m4] = await Promise.all([
        import('./class12/english/eng_batch1_cbse'),
        import('./class12/english/eng_batch2_kvs'),
        import('./class12/english/eng_batch3_oswal'),
        import('./class12/english/eng_batch4_mocks'),
      ]);
      return [
        ...m1.CLASS_12_ENG_BATCH1_PAPERS,
        ...m2.CLASS_12_ENG_BATCH2_PAPERS,
        ...m3.CLASS_12_ENG_BATCH3_PAPERS,
        ...m4.CLASS_12_ENG_BATCH4_PAPERS,
      ];
    }),
};

async function loadFromSubjectMap<K extends string>(
  map: Record<K, () => Promise<PyqPaper[]>>,
  subjectKey: SubjectKey | 'ALL'
): Promise<PyqPaper[]> {
  if (subjectKey !== 'ALL' && subjectKey in map) {
    return map[subjectKey as K]();
  }
  const batches = await Promise.all(Object.values<() => Promise<PyqPaper[]>>(map).map((fn) => fn()));
  return batches.flat();
}

const loadJeeMainOnly = () =>
  cachedLoad('comp:jee_main', async () => (await import('./jee_main_pyq')).JEE_MAINS_PYQ_PAPERS);

const loadNeetOnly = () =>
  cachedLoad('comp:neet', async () => (await import('./neet_pyq')).NEET_UG_PYQ_PAPERS);

const loadJeeAdvancedOnly = () =>
  cachedLoad('comp:jee_adv', async () => (await import('./jee_advanced_pyq')).JEE_ADVANCED_PYQ_PAPERS);

async function loadClass12Pcm(subjectKey: SubjectKey | 'ALL'): Promise<PyqPaper[]> {
  const pcmKeys: Array<'physics' | 'chemistry' | 'mathematics'> = ['physics', 'chemistry', 'mathematics'];
  if (subjectKey !== 'ALL' && pcmKeys.includes(subjectKey as 'physics' | 'chemistry' | 'mathematics')) {
    return CLASS_12_SUBJECT_LOADERS[subjectKey as 'physics' | 'chemistry' | 'mathematics']();
  }
  const chunks = await Promise.all(pcmKeys.map((k) => CLASS_12_SUBJECT_LOADERS[k]()));
  return chunks.flat();
}

async function loadClass12Pcb(subjectKey: SubjectKey | 'ALL'): Promise<PyqPaper[]> {
  const pcbKeys: Array<'biology' | 'physics' | 'chemistry'> = ['biology', 'physics', 'chemistry'];
  if (subjectKey !== 'ALL' && pcbKeys.includes(subjectKey as 'biology' | 'physics' | 'chemistry')) {
    return CLASS_12_SUBJECT_LOADERS[subjectKey as 'biology' | 'physics' | 'chemistry']();
  }
  const chunks = await Promise.all(pcbKeys.map((k) => CLASS_12_SUBJECT_LOADERS[k]()));
  return chunks.flat();
}

/**
 * Loads only the minimal subject/track PYQ chunks required by PyqHubPage and GlobalSearchModal.
 */
export async function loadPyqVault(targetClass: string, selectedSubject = 'ALL'): Promise<PyqPaper[]> {
  const subjectKey = normalizeSubjectKey(selectedSubject);

  if (targetClass === 'Class 9') {
    return loadFromSubjectMap(CLASS_9_SUBJECT_LOADERS, subjectKey);
  }
  if (targetClass === 'Class 10') {
    return loadFromSubjectMap(CLASS_10_SUBJECT_LOADERS, subjectKey);
  }
  if (targetClass === 'Class 11') {
    return loadFromSubjectMap(CLASS_11_SUBJECT_LOADERS, subjectKey);
  }
  if (targetClass === 'Class 12') {
    return loadFromSubjectMap(CLASS_12_SUBJECT_LOADERS, subjectKey);
  }
  if (targetClass === 'JEE Mains') {
    const [jee, pcm] = await Promise.all([loadJeeMainOnly(), loadClass12Pcm(subjectKey)]);
    return [...jee, ...pcm];
  }
  if (targetClass === 'NEET UG') {
    const [neet, pcb] = await Promise.all([loadNeetOnly(), loadClass12Pcb(subjectKey)]);
    return [...neet, ...pcb];
  }
  if (targetClass === 'JEE Advanced') {
    const [adv, jee, pcm] = await Promise.all([
      loadJeeAdvancedOnly(),
      loadJeeMainOnly(),
      loadClass12Pcm(subjectKey),
    ]);
    return [...adv, ...jee.slice(0, 6), ...pcm];
  }

  // 'ALL': load across classes (scoped by subjectKey when a subject is chosen)
  const [c10, c9, c11, c12] = await Promise.all([
    loadFromSubjectMap(CLASS_10_SUBJECT_LOADERS, subjectKey),
    loadFromSubjectMap(CLASS_9_SUBJECT_LOADERS, subjectKey),
    loadFromSubjectMap(CLASS_11_SUBJECT_LOADERS, subjectKey),
    loadFromSubjectMap(CLASS_12_SUBJECT_LOADERS, subjectKey),
  ]);
  return [...c10, ...c9, ...c11, ...c12];
}
