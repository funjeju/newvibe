// 관리자 설정
// 여기에 관리자 이메일 주소를 추가하세요
export const ADMIN_EMAILS = [
'naggu1999@naver.com',
];

// 관리자 user_id로도 확인 가능
export const ADMIN_USER_IDS = [
  // 예: 'user-id-here',
];

/**
 * 사용자가 관리자인지 확인
 */
export const isAdmin = (userEmail?: string, userId?: string): boolean => {
  if (userEmail && ADMIN_EMAILS.includes(userEmail)) {
    return true;
  }
  if (userId && ADMIN_USER_IDS.includes(userId)) {
    return true;
  }
  return false;
};


