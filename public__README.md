# 구로구 생존일지 v0.24

- v0.24: 좌클릭으로 카메라의 수평 방향에 에너지파 발사. 클릭 시 방향 고정, UI 및 일시정지 화면에서는 발사하지 않음. 기존 강화 및 저장 유지.
- v0.24 테스트: tests-v24.txt. 실제 브라우저 입력 및 렌더링은 미검증.

- 점프대의 보행 착지 면제를 탈것에는 적용하지 않음. 자동차, 버기, 호버보드는 착지에 따른 내구도 감소. 내구도 0이면 탈것을 제거하고 자동 하차, 해당 세션 및 저장 기록에서 재생성하지 않음. 탑승 중에는 동일 착지의 HP 중복 감소 방지.
- 에너지파 강화: Lv.1~5 개수 1~5, Lv.6~10 사정거리 12.6m에서 단계별 3m 증가(최대 27.6m), 크기 고정. MAX 표시. 기존 상점 및 아이템 사용 방식 유지.
- 반복 목표: 현재 위치에서 55~180m 떨어진 활성 청크의 도로 또는 장애물이 없는 지면을 우선 선정, 높이 110m 금색 빛 기둥, 지도 금색 마름모 및 HUD 거리/방향 표시. 목표 도달 시 25코인 지급 및 새 목표 설정, 자동 저장. 완전한 경로 탐색 검증은 미구현.
- 기존 v0.22 로컬 저장 키 호환. 새 파일 경로에서는 브라우저에 따라 저장이 공유되지 않을 수 있음. 이전 강화 레벨은 새로운 사정거리 규칙으로 전환.
- 검증: tests-v23.txt. 실제 브라우저 렌더링 및 시각적 품질은 미검증.

## 이전 버전

# 구로구 생존일지 v0.22

- 왼쪽 HUD: 구로구에서 살아남기. 우측 D-DAY와 코인 표시. D-DAY 1부터 시작하여 생존 300초마다 1 증가. 180초 종료 조건 제거. 게임 시작 후 5초 동안 좀비 추격 및 접촉 피해 유예.
- 코인 5개 보상 및 강화 아이템 드롭, 회복 아이템 활성 청크당 최대 2개 및 지도 빨간 십자 표시. Q 회복(40 HP, 상한 120). B 상점(일시정지): 회복 30코인, 강화 60코인, 탈것 수리 40코인(내구도 +40).
- 가상 에너지파 Lv.1~5 개수 1~5, Lv.6~10 크기 16%씩 증가, 최대 180%. 최대 레벨 강화 아이템 획득 시 10코인 전환.
- 자동차/버기 내구도 100, 호버보드 70. 낙하 및 고정 장애물/차량 충돌 시 내구도 감소, 정상 제동은 제외. 내구도 0이면 주행 불가, 수리 또는 하차.
- 10초마다 및 페이지 종료 시 로컬 저장: 생존 일수/시간, HP, 코인, 키트, 강화, 획득/드롭 기록, 차량 내구도. 이어서 하기 시 안전하게 저장된 보행 위치 복원, 공중/탑승 중 저장은 시작 위치로 복귀. 같은 브라우저/같은 파일 주소에서 저장소가 허용되어야 함. 게임 오버/새 게임은 생존 기록 초기화.
- 전체 HTML은 GLB 내장, Three.js CDN 연결 필요. 연결 실패 시 대체 렌더러.
- 검증: tests-v22.txt 참조. 브라우저 파일 접속이 ERR_BLOCKED_BY_ADMINISTRATOR로 차단되어 실제 UI와 GLB 렌더링 미검증.

## v0.21 — 구로구 생존일지

- F 가상 에너지파: 한 번 접촉하면 좀비를 즉시 비활성화하고 화면에서 제거. 기존 비그래픽 효과, 발사 속도 및 범위 유지. 만료된 효과 재사용 방지.
- 차량 회전 시 고정 장애물과 새로 겹치는 자세 제한. 하차 공간은 플레이어 크기 및 주차 차량까지 검사.
- 자동 회귀 테스트와 브라우저 검증 여부는 tests-v21.txt 및 배포 안내 참조.

## v0.20 — 구로구 생존일지

- 차량 주변 가상 캐릭터의 비접촉 회피 위치 보간, 자세 변화 및 보행 동작을 GLB와 대체 렌더러에 적용. 차량 물리 충돌 피해 모델 없음.
- 착지 순간 내부 속도 변수로 HP 차감, 일반 점프와 정상 글라이더 착지 면제. 동일한 착지 이벤트 중복 차감 방지. 차량 탑승 중에는 적용하지 않음. 일반적인 점프 패드 착지는 면제.
- 착지 피해 HUD 및 기존 HP/목표 유지.
- 실제 브라우저 렌더링 미검증.

## v0.19 — 구로구 생존일지

- F: traveling fictional energy orb, visible trail, obstacle-blocked, abstract stun and removal. No physical injury effects.
- Zombies yield to vehicles rather than stopping them; building and car collision unchanged.
- Animated title entrance, reduced-motion preference respected.
- HP and survival settings unchanged. Browser/GLB rendering not verified.

## v0.18 — 구로구 생존일지

- HP 120; 자동차와 버기 탑승 시 좀비 접촉 피해 면제 (호버보드 제외).
- F: 비그래픽 가상 충격파 및 기존 리깅 동작 연동, 두 번 반응하면 해당 좀비 비활성화.
- 시작 화면 및 최소 HUD; I로 상세 HUD 표시. M 지도, R 재시작.
- GLB 렌더링 품질은 브라우저에서 별도 확인 필요.

# SKYLINE — Nightfall v0.17

Night-time fictional zombie survival / urban escape game built from v0.16. Open SKYLINE_Nightfall_v17.html directly in Chrome or Edge; internet is required for Three.js and GLB rendering, otherwise fallback renderer is used. Source project: serve this folder via a local static server (start.bat).

- Hardcore goal: survive 180 seconds and travel 650 m, 100 HP, 28 HP per zombie contact, 0.85 s contact cooldown. Time-dependent pursuit speed increases. R restarts. No weapons or graphic combat.
- Initial 25 chunks: 2,511 building collision/render structures (OSM + infill + procedural buildings), 1,020 zombie actors. AI updates nearby agents; rendering is capped at the nearest 64 within 72 m. Counts vary as chunks stream. Retains map, vehicle, jetpack, glider, parkour, jump pads. Fictional zombie GLB supplied by user (4,658 triangles, rigged); removed pedestrian model from this version.
- Controls: WASD, Shift sprint/boost, Space jump/thrust, E vehicle, C slide/brake/drift, G jetpack, H glider, F goal, M map, Tab archive, R restart.
- Verification: 65/65 Node tests passed; prior obsolete pedestrian behavior and old density limit tests replaced; drift physics regression isolated from zombie contacts. Actual browser/GLB rendering and FPS not verified (browser navigation blocked). AI uses local collision avoidance, not full navigation meshes; geometry is simplified; some agents may get stuck and some routes may be blocked by dense construction.
- Map data: supplied OSM/COP30; real building/road layouts are supplemented by fictional infill. © OpenStreetMap contributors. https://www.openstreetmap.org/copyright
