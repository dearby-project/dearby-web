import type { CardFieldGroup } from '@dearby/design-system';
import {
  contactLabel,
  CONTACT_ICONS,
  EMPLOYMENT_STATUSES,
  linkLabel,
  phoneDisplay,
  socialKindIcon,
  socialLinkLabel,
  type MyProfile,
} from '@/entities/profile';
import type { Project } from '@/entities/project';
import type { Card, CardItem, CardItemKind } from '../model/types';

/** 명함은 다섯 장까지(docs/api/card.md, 서버가 만든 기본 명함도 센다) */
export const CARD_LIMIT = 5;

/** 항목을 가리키는 열쇠(종류와 ref). 디자인 시스템 CardFields의 key로 쓴다 */
export const cardItemKey = ({ kind, ref }: CardItem) => `${kind}|${ref ?? ''}`;

export function cardItemOf(key: string): CardItem {
  const at = key.indexOf('|');
  const ref = key.slice(at + 1);
  return { kind: key.slice(0, at) as CardItemKind, ref: ref || null };
}

/** 목록 행 오른쪽의 한 줄: 무엇이 담겼는지 */
export const cardSummary = (card: Card) =>
  card.items.length === 0 ? '빈 명함' : `항목 ${card.items.length}개`;

/**
 * 명함에 담을 수 있는 항목(docs/api/card.md "항목"): 지금 프로필과 프로젝트에 값이 있는 것만 묶음마다 늘어놓는다
 * (값이 없는 항목은 서버가 받지 않는다. 구직 중과 활동 기록 둘은 늘 담을 수 있다). 핸들 · 닉네임 · 사진은 늘 보여 항목이 아니다.
 * 현직업의 ref는 조직 id, 직무가 있으면 `조직 id:직무 분류 id`다
 */
export function cardFieldGroups(
  profile: MyProfile,
  projects: Project[],
  items: CardItem[],
): CardFieldGroup[] {
  const on = new Set(items.map(cardItemKey));
  const item = (
    kind: CardItemKind,
    ref: string | null,
    label: string,
    icon?: CardFieldGroup['items'][number]['icon'],
  ) => {
    const key = cardItemKey({ kind, ref });
    return { key, label, icon, checked: on.has(key) };
  };
  const status = EMPLOYMENT_STATUSES.find(
    (entry) => entry.value === profile.employmentStatus,
  );
  const groups: CardFieldGroup[] = [
    {
      title: '기본',
      items: [
        ...(profile.realName
          ? [item('REAL_NAME', null, `실명 ${profile.realName}`)]
          : []),
        ...(profile.bio ? [item('BIO', null, '소개')] : []),
      ],
    },
    {
      title: '직업',
      items: [
        ...(status
          ? [item('EMPLOYMENT_STATUS', null, `지금 상태 ${status.label}`)]
          : []),
        ...profile.currentJobs.map((job) =>
          item(
            'CURRENT_JOB',
            job.job
              ? `${job.organization.id}:${job.job.id}`
              : job.organization.id,
            [job.organization.name, job.job?.name, job.rank?.name]
              .filter(Boolean)
              .join(' · '),
          ),
        ),
        ...(profile.desiredJobs.length > 0
          ? [
              item(
                'DESIRED_JOBS',
                null,
                `희망 직무 ${profile.desiredJobs.map((job) => job.name).join(', ')}`,
              ),
            ]
          : []),
        item('JOB_SEEKING', null, '구직 중'),
      ],
    },
    {
      title: '연락처',
      items: profile.contacts.map((contact) =>
        item(
          'CONTACT',
          contact.type,
          `${contactLabel(contact.type)} ${contact.type === 'phone' ? phoneDisplay(contact.value) : contact.value}`,
          contact.type === 'email' || contact.type === 'phone'
            ? CONTACT_ICONS[contact.type]
            : socialKindIcon(contact.type),
        ),
      ),
    },
    {
      title: 'SNS · 링크',
      items: [
        ...profile.socialLinks.map((link) =>
          item(
            'SOCIAL_LINK',
            link.type,
            [socialLinkLabel(link.type), link.username]
              .filter(Boolean)
              .join(' '),
            socialKindIcon(link.type),
          ),
        ),
        ...profile.links.map((link) =>
          item('LINK', link.url, linkLabel(link), 'link'),
        ),
      ],
    },
    {
      title: '활동 기록',
      items: [
        item('PARTICIPATING_ACTIVITIES', null, '참여 중인 활동'),
        item('PAST_ACTIVITIES', null, '지난 활동'),
      ],
    },
    {
      title: '프로젝트',
      items: projects.map((project) =>
        item('PROJECT', project.id, project.name),
      ),
    },
  ];
  return groups.filter((group) => group.items.length > 0);
}
