export {
  useMyAffiliations,
  useMyClubRequests,
  useProgramRegistration,
  useRegisteredPrograms,
  useRemoveAffiliation,
  useRequestClub,
  useSetRegistration,
  useVerifyAffiliation,
} from './api/affiliation';
export { affiliationErrorText, registrationErrorText } from './lib/messages';
export {
  clearPendingAffiliation,
  readPendingAffiliation,
  savePendingAffiliation,
  type PendingAffiliation,
} from './lib/pending';
export type {
  Affiliation,
  ClubAffiliation,
  ClubRequest,
  ClubRequestInput,
  ClubRequestStatus,
  MyAffiliations,
  ProgramRegistration,
} from './model/types';
