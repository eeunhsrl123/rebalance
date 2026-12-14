# 아키텍처

## 레이어

- `index.html`, 스타일 파일, 로컬 자산이 브라우저 앱의 진입점을 구성합니다.
- `app.js`가 해시 라우팅, 안전 게이트, 설정 화면과 결과를 소유합니다. `dashboard.js`는 기록 화면과 차트의 리사이즈를 담당하며 화면 이탈 시 옵저버를 해제합니다.
- `engine.js`가 캔버스와 DPR, HUD, 타이머, 오디오, 입력 전달, 리사이즈와 운동 종료를 관리합니다.
- `modes/`는 모드별 표적의 상태와 그리기만 관리합니다. VOR과 두 표적 전환은 방향변경 시 음높이 큐를 반환하고 엔진이 재생합니다.
- `storage.js`가 모든 저장을 처리합니다. `difficulty.js`, `stats.js`, `marker.js`의 글자 선택은 독립적으로 테스트합니다.

## 운동 모드 계약

모드는 `id`, `name`, `short`, `description`, `hasScore`, `defaultDurationSec`, `controls`와 `create({width,height,level})`을 제공합니다. 컨트롤 정의에는 범위 또는 선택지 메타데이터가 포함됩니다.

인스턴스는 `params`, `update(dt)`, `render(ctx,w,h)`, `setControl(key,value)`를 제공합니다. 선택 메서드는 `resize(w,h)`, `onPointer(type,x,y)`, `onKey(type,key)`, `getScore()`입니다. 시간 단위는 초, 좌표 단위는 CSS 픽셀입니다. 게임 좌표는 리사이즈 시 비례 위치를 유지합니다.

## 생명주기

설정 화면은 안전 확인을 검사하며 시작 버튼에서도 확인합니다. 카운트다운 후 rAF에서 게임과 시계를 진행합니다. 일시정지 중에는 프레임 요청을 유지하면서 시간, 게임 상태, 모드 입력을 정지합니다. 시간 슬라이더의 새 값은 항상 `ceil(elapsed)+3`초 이상입니다. 시간 만료, 즉시 중지, 해시 이동은 모두 동일한 종료 함수로 모이며 해당 함수가 프레임, 타이머, 이벤트와 옵저버를 해제합니다. 해시 이동은 결과 표시와 저장을 건너뜁니다.

## 저장 모델

| 키 | 필드 |
| --- | --- |
| `vrt.sessions.v1` | date, ts, mode, level, durationSec, completed, score, symptomScore |
| `vrt.settings.v1` | sound, lastLevels, bulkLevel, bulkDurationSec, safetyAck, safetyAckTs, seenModes |

날짜 키는 브라우저의 로컬 달력을 사용합니다. 저장 실패 시 세션 쓰기는 오래된 기록부터 제거하며 재시도합니다. 결과 입력은 세션의 고유 시각을 사용해 다른 세션의 증상 값이 바뀌지 않도록 합니다. 손상된 JSON에는 기본값을 사용합니다. 기록의 텍스트는 DOM의 textContent로 출력합니다.

## 난이도

기록이 없으면 Lv.3에서 시작합니다. 중단이나 8점 이상은 한 단계 낮추고, 6~7점은 현재 수준을 상한으로 합니다. 비점수형은 같은 레벨의 연속 완료 두 회와 그중 한 회 이상의 명시적 저증상 보고로 상향합니다. 점수형은 명시적 저증상 보고와 `level × 5` 이상의 점수가 필요합니다. 공통 난이도와 수동 설정에도 안전 상한을 적용합니다. 모션 감소 시 초기 추천을 한 단계 낮춥니다.
