'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  useSaveProgram,
  useTags,
  type Program,
  type ProgramBody,
  type ProgramKind,
} from '@/entities/program';
import { uploadJpeg, UploadPutError } from '@/entities/upload';
import { openCreateProfile } from '@/features/create-profile';
import { ApiError, errorMessage } from '@/shared/api';
import {
  fitJpeg,
  ImageDecodeError,
  isProviderOff,
  markProviderOff,
} from '@/shared/lib';
import {
  blankValues,
  bodyOf,
  valuesOf,
  type ProgramValues,
} from '../lib/program-body';

/** 서버가 저장소를 꺼 두었다고 답하면(503 STORAGE_DISABLED) 그 탭에서 커버 추가를 숨긴다(프로필 사진과 같은 키) */
const STORAGE = 'storage';

/** 커버의 긴 변 최대 픽셀. 대기열 카드는 짧은 변 600 이상이어야 커버를 쓴다(docs/api/program.md "썸네일과 커버") */
const COVER_SIDE = 1920;

/** 서버의 PROGRAM_COVER 최대(5MB) */
const COVER_MAX_BYTES = 5 * 1024 * 1024;

/** 새로 고른 커버: 줄인 JPEG와 크기, 미리 보기 주소, 올렸으면 업로드 id(저장만 다시 할 때 쓴다) */
type NewCover = {
  blob: Blob;
  width: number;
  height: number;
  preview: string;
  uploadId?: string;
};

/** 커버 칸: 받은 그대로(keep) · 새로 고름(new) · 없음(null) */
export type CoverValue =
  | { type: 'keep'; url: string; width: number; height: number }
  | ({ type: 'new' } & NewCover)
  | null;

const coverOf = (program?: Program): CoverValue =>
  program?.cover ? { type: 'keep', ...program.cover } : null;

/** 저장 실패 문장. 서버가 준 문장(detail)이 있으면 그것 */
function saveMessage(error: unknown) {
  if (error instanceof ImageDecodeError)
    return '이 사진은 쓸 수 없어요. 다른 사진을 골라 주세요';
  if (error instanceof UploadPutError)
    return '커버를 올리지 못했어요. 연결을 확인하고 다시 시도해 주세요';
  if (error instanceof ApiError)
    switch (error.code) {
      case 'STORAGE_DISABLED':
        return '지금은 커버를 올릴 수 없어요. 커버를 빼고 저장해 주세요';
      case 'PROFILE_REQUIRED':
        return '프로필을 만든 뒤 열 수 있어요';
      case 'UPLOAD_NOT_FOUND':
      case 'UPLOAD_MISMATCH':
        return '올린 커버를 찾지 못했어요. 다시 저장하면 새로 올려요';
    }
  return errorMessage(error, '저장하지 못했어요. 다시 시도해 주세요');
}

/**
 * 프로그램 만들기 · 고치기 폼(시안 ㉙-b2 · L②-d). program이 없으면 만든다(kind는 개설 시작에서 고른 목록의 첫 종류).
 * 저장: 새 커버가 있으면 올리고(PROGRAM_COVER) 업로드 id로, 그다음 POST · PUT. 다른 칸 오류(400 · 409)로 다시 저장할 때는 같은 업로드 id를 쓰고,
 * 업로드를 찾지 못했거나 PUT이 실패했으면 새로 올린다. 프로필이 없으면(409 PROFILE_REQUIRED) 프로필 만들기를 연다
 */
export function useProgramForm({
  program,
  kind,
  onSaved,
}: {
  program?: Program;
  kind: ProgramKind;
  onSaved: (program: Program) => void;
}) {
  const [initial] = useState(() =>
    program ? valuesOf(program) : blankValues(kind),
  );
  const [values, setValues] = useState(initial);
  const [cover, setCover] = useState<CoverValue>(() => coverOf(program));
  const [preparing, setPreparing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageOff, setStorageOff] = useState(() => isProviderOff(STORAGE));
  const save = useSaveProgram(program?.id);
  const tags = useTags();
  // 미리 보기 주소는 바꾸거나 화면을 떠날 때 놓는다
  const preview = cover?.type === 'new' ? cover.preview : null;
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  // 고른 파일을 줄이는 동안 다시 고르면 마지막 것만 남긴다
  const picking = useRef(0);

  const set = <K extends keyof ProgramValues>(
    key: K,
    value: ProgramValues[K],
  ) => setValues((current) => ({ ...current, [key]: value }));

  const pickCover = async (file: File) => {
    const turn = ++picking.current;
    setError(null);
    setPreparing(true);
    try {
      const fitted = await fitJpeg(file, COVER_SIDE, COVER_MAX_BYTES);
      if (turn !== picking.current) return;
      setCover({
        type: 'new',
        ...fitted,
        preview: URL.createObjectURL(fitted.blob),
      });
    } catch (caught) {
      if (turn === picking.current) setError(saveMessage(caught));
    } finally {
      if (turn === picking.current) setPreparing(false);
    }
  };

  const coverChanged =
    cover?.type === 'new' ||
    (cover?.type ?? null) !== (program?.cover ? 'keep' : null);
  const unsaved =
    coverChanged ||
    (Object.keys(values) as (keyof ProgramValues)[]).some((key) =>
      Array.isArray(values[key])
        ? (values[key] as string[]).join() !== (initial[key] as string[]).join()
        : values[key] !== initial[key],
    );
  const saving = uploading || save.isPending;

  const coverBody = async (): Promise<ProgramBody['cover']> => {
    if (!cover) return null;
    if (cover.type === 'keep')
      return { url: cover.url, width: cover.width, height: cover.height };
    let { uploadId } = cover;
    if (!uploadId) {
      setUploading(true);
      try {
        uploadId = await uploadJpeg('PROGRAM_COVER', cover.blob);
      } finally {
        setUploading(false);
      }
      const uploaded = uploadId;
      setCover((current) =>
        current?.type === 'new' && current.blob === cover.blob
          ? { ...current, uploadId: uploaded }
          : current,
      );
    }
    return { uploadId, width: cover.width, height: cover.height };
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (saving || preparing || !values.name.trim()) return;
    setError(null);
    try {
      const saved = await save.mutateAsync(
        bodyOf(values, await coverBody(), program),
      );
      onSaved(saved);
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.code === 'STORAGE_DISABLED') {
          markProviderOff(STORAGE);
          setStorageOff(true);
        }
        if (caught.code === 'PROFILE_REQUIRED') openCreateProfile();
        // 붙이지 못한 업로드는 다시 쓰지 않는다
        if (
          caught.code === 'UPLOAD_NOT_FOUND' ||
          caught.code === 'UPLOAD_MISMATCH'
        )
          setCover((current) =>
            current?.type === 'new'
              ? { ...current, uploadId: undefined }
              : current,
          );
      }
      setError(saveMessage(caught));
    }
  };

  return {
    values,
    set,
    tags: {
      data: tags.data,
      isPending: tags.isPending,
      isError: tags.isError,
      retry: () => void tags.refetch(),
    },
    cover,
    pickCover: (file: File) => void pickCover(file),
    removeCover: () => setCover(null),
    preparing,
    storageOff,
    unsaved,
    saving,
    invalid: !values.name.trim(),
    error,
    submit,
  };
}

export type ProgramForm = ReturnType<typeof useProgramForm>;
