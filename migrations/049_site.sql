CREATE INDEX idx_public_posts_order ON posts(board,display_order,id) WHERE deleted_at IS NULL AND approval_status='approved' AND visibility='public';
CREATE INDEX idx_consultation_recent ON form_submissions(form_id,created_at DESC,id,status);
UPDATE site_settings SET setting_value='["dashboard","users","posts","media","settings","modules","audit","forms"]' WHERE setting_key='enabled_modules';
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('info','기본 정보','첫 번째 글의 전화번호, 주소, 상담 시간과 안내가 홈페이지 아래에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('info-phone','info','phone','전화번호','text',1,'[]','','02-000-0000',0,unixepoch()*1000,unixepoch()*1000),
 ('info-address','info','address','주소','text',1,'[]','','',1,unixepoch()*1000,unixepoch()*1000),
 ('info-hours','info','hours','상담 시간','text',0,'[]','','',2,unixepoch()*1000,unixepoch()*1000),
 ('info-notice','info','notice','추가 안내','textarea',0,'[]','한 줄에 하나씩 적습니다.','',3,unixepoch()*1000,unixepoch()*1000),
 ('info-business','info','business','사업자 정보','text',0,'[]','','사업자등록번호 000-00-00000',4,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('info','info-1','조립특허사무소','','<p>조립특허사무소</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('info-1','info-phone','02-000-0000'),
 ('info-1','info-address','서울특별시 강남구 조립로 40, 7층'),
 ('info-1','info-hours','평일 오전 9시 30분부터 오후 6시 30분까지'),
 ('info-1','info-notice','상담 내용은 계약 전에도 비밀로 지킵니다'),
 ('info-1','info-business','사업자등록번호 000-00-00000'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='info' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('rights','권리','앞의 4개 글이 도면 번호 10, 20, 30, 40에 차례로 연결됩니다. 보호 기간과 비용표에도 같은 글이 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('rights-part','rights','part','지키는 부분','text',1,'[]','','',0,unixepoch()*1000,unixepoch()*1000),
 ('rights-term','rights','term','보호 기간','text',0,'[]','','출원한 날부터 20년',1,unixepoch()*1000,unixepoch()*1000),
 ('rights-years','rights','years','기간(년)','number',0,'[]','막대 길이를 정합니다.','20',2,unixepoch()*1000,unixepoch()*1000),
 ('rights-renew','rights','renew','갱신 여부','select',0,'["갱신 없음","계속 갱신"]','','',3,unixepoch()*1000,unixepoch()*1000),
 ('rights-apply_price','rights','apply_price','출원 비용','text',0,'[]','','330,000원',4,unixepoch()*1000,unixepoch()*1000),
 ('rights-register_price','rights','register_price','등록 비용','text',0,'[]','','220,000원',5,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('rights','rights-1','디자인','우산을 폈을 때의 모양, 천의 무늬와 색처럼 눈에 보이는 생김새를 지킵니다. 비슷하게 생긴 제품도 막을 수 있습니다.','<p>우산을 폈을 때의 모양, 천의 무늬와 색처럼 눈에 보이는 생김새를 지킵니다. 비슷하게 생긴 제품도 막을 수 있습니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('rights','rights-2','특허','버튼을 누르면 펴지는 방식처럼 새로운 기술을 지킵니다. 모양이 달라도 같은 원리를 쓰면 막을 수 있습니다.','<p>버튼을 누르면 펴지는 방식처럼 새로운 기술을 지킵니다. 모양이 달라도 같은 원리를 쓰면 막을 수 있습니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('rights','rights-3','실용신안','이미 있는 물건을 더 편하게 고친 구조를 지킵니다. 특허만큼 새롭지 않은 개선도 검토할 수 있습니다.','<p>이미 있는 물건을 더 편하게 고친 구조를 지킵니다. 특허만큼 새롭지 않은 개선도 검토할 수 있습니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('rights','rights-4','상표','이름과 로고를 지킵니다. 팔 제품의 종류를 정해 출원하고, 10년마다 갱신하면 계속 쓸 수 있습니다.','<p>이름과 로고를 지킵니다. 팔 제품의 종류를 정해 출원하고, 10년마다 갱신하면 계속 쓸 수 있습니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('rights-1','rights-part','겉모양과 무늬'),
 ('rights-1','rights-term','출원한 날부터 20년'),
 ('rights-1','rights-years','20'),
 ('rights-1','rights-renew','갱신 없음'),
 ('rights-1','rights-apply_price','330,000원'),
 ('rights-1','rights-register_price','220,000원'),
 ('rights-2','rights-part','저절로 펴지는 구조'),
 ('rights-2','rights-term','출원한 날부터 20년'),
 ('rights-2','rights-years','20'),
 ('rights-2','rights-renew','갱신 없음'),
 ('rights-2','rights-apply_price','1,650,000원부터'),
 ('rights-2','rights-register_price','550,000원부터'),
 ('rights-3','rights-part','쓰기 편하게 고친 손잡이'),
 ('rights-3','rights-term','출원한 날부터 10년'),
 ('rights-3','rights-years','10'),
 ('rights-3','rights-renew','갱신 없음'),
 ('rights-3','rights-apply_price','1,100,000원부터'),
 ('rights-3','rights-register_price','440,000원부터'),
 ('rights-4','rights-part','제품에 붙인 이름'),
 ('rights-4','rights-term','등록부터 10년, 계속 갱신'),
 ('rights-4','rights-years','10'),
 ('rights-4','rights-renew','계속 갱신'),
 ('rights-4','rights-apply_price','한 분류 220,000원'),
 ('rights-4','rights-register_price','한 분류 165,000원'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='rights' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('steps','진행 순서','제목과 요약이 순서대로 표시됩니다. 강조로 정하면 표시점이 주황색으로 바뀝니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,required,options_json,description,placeholder,sort_order,created_at,updated_at) VALUES
 ('steps-when','steps','when','시기','text',0,'[]','','3주',0,unixepoch()*1000,unixepoch()*1000),
 ('steps-mark','steps','mark','강조 여부','select',0,'["보통","강조"]','','',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('steps','steps-1','먼저 나온 것 찾기','국내외 자료를 찾아 등록 가능성을 알려 드립니다.','<p>국내외 자료를 찾아 등록 가능성을 알려 드립니다.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-2','명세서 쓰기','발명한 분과 두 번 만나 지킬 범위를 정합니다.','<p>발명한 분과 두 번 만나 지킬 범위를 정합니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-3','순서가 정해지는 날','같은 발명이라면 하루라도 먼저 낸 쪽이 앞섭니다.','<p>같은 발명이라면 하루라도 먼저 낸 쪽이 앞섭니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-4','심사 답변','거절 이유를 받으면 의견서와 고친 명세서를 냅니다.','<p>거절 이유를 받으면 의견서와 고친 명세서를 냅니다.</p>',3,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('steps','steps-5','등록료 내기','등록료를 내면 그때부터 권리가 생깁니다.','<p>등록료를 내면 그때부터 권리가 생깁니다.</p>',4,'published',1,unixepoch()*1000,unixepoch()*1000);
WITH v(slug,field_id,value_text) AS (VALUES
 ('steps-1','steps-when','5일'),
 ('steps-1','steps-mark','보통'),
 ('steps-2','steps-when','3주'),
 ('steps-2','steps-mark','보통'),
 ('steps-3','steps-when','출원한 날'),
 ('steps-3','steps-mark','강조'),
 ('steps-4','steps-when','통지 후 2개월 안'),
 ('steps-4','steps-mark','보통'),
 ('steps-5','steps-when','결정 후 3개월 안'),
 ('steps-5','steps-mark','보통'))
INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) SELECT p.id,v.field_id,v.value_text,unixepoch()*1000 FROM v JOIN posts p ON p.board='steps' AND p.slug=v.slug;
INSERT INTO boards(slug,name,description,default_sort,categories_enabled,created_at,updated_at) VALUES('notices','공개 전 확인','제목과 요약이 짙은 배경 위에 표시됩니다.','display_asc',0,unixepoch()*1000,unixepoch()*1000);
INSERT INTO posts(board,slug,title,excerpt,body,display_order,status,published,created_at,updated_at) VALUES
 ('notices','notices-1','이미 공개했다면','처음 공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.','<p>처음 공개한 날부터 12개월 안에는 예외를 인정받아 출원할 수 있습니다. 공개한 날의 자료를 남겨 두세요.</p>',0,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('notices','notices-2','투자 설명을 앞뒀다면','발표 전에 출원하거나 비밀유지계약을 먼저 맺는 편이 안전합니다.','<p>발표 전에 출원하거나 비밀유지계약을 먼저 맺는 편이 안전합니다.</p>',1,'published',1,unixepoch()*1000,unixepoch()*1000),
 ('notices','notices-3','해외에도 팔 계획이라면','나라마다 따로 출원합니다. 특허는 국내 출원일부터 12개월 안에 내면 그 날짜를 인정받습니다.','<p>나라마다 따로 출원합니다. 특허는 국내 출원일부터 12개월 안에 내면 그 날짜를 인정받습니다.</p>',2,'published',1,unixepoch()*1000,unixepoch()*1000);
INSERT INTO forms(id,slug,title,description,kind,fields_json,consent_text,enabled,created_at,updated_at) VALUES('consultation','consultation','출원 상담 신청','아이디어의 자세한 내용은 적지 마시고, 어떤 물건인지만 알려 주세요. 전화로 이어서 여쭙니다.','consultation','[{"key":"name","label":"이름","type":"text","required":true},{"key":"phone","label":"전화번호","type":"tel","required":true},{"key":"right","label":"지키고 싶은 것","type":"select","required":true,"options":["새로운 기술","제품의 모양","이름이나 로고","아직 잘 모르겠습니다"]},{"key":"opened","label":"이미 공개했나요","type":"select","required":true,"options":["아직 공개하지 않았습니다","판매하거나 온라인에 올렸습니다","발표나 전시를 했습니다"]},{"key":"message","label":"어떤 물건인가요","type":"textarea","required":false}]','이름, 전화번호, 문의 내용을 상담 안내에 사용하는 데 동의합니다.',1,unixepoch()*1000,unixepoch()*1000);
