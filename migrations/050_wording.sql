-- 원래 문구 그대로인 글과 안내만 다듬는다. 직접 고친 내용은 바꾸지 않는다.
UPDATE posts SET body='<p>공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.</p>' WHERE board='notices' AND slug='notices-1' AND body='<p>처음 공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.</p>';
UPDATE posts SET excerpt='공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.' WHERE board='notices' AND slug='notices-1' AND excerpt='처음 공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.';
UPDATE boards SET description='맨 위 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 아래에 표시됩니다.' WHERE slug='info' AND description='첫 번째 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 아래에 표시됩니다.';
