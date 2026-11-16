import { AffiliationsScreen } from '@/features/affiliation';
import { AppShell } from '@/widgets/app-shell';

/** 설정 › 소속(/settings/affiliations, 로그인해야 열린다): 소속 인증 · 동아리 소속 · 동아리 등록 요청(features/affiliation) */
export function AffiliationSettingsPage() {
  return (
    <AppShell active="profile" title="소속">
      <AffiliationsScreen />
    </AppShell>
  );
}
