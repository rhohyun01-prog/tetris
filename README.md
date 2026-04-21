[프롬프트]

다음 요구사항에 맞춰 웹브라우저에서 실행 가능한 기본 테트리스 게임을 만들어줘. 

[기본 설정]
- 게임 보드 크기: 가로 10칸, 세로 20칸의 격자(Grid) 형태
- 블록(테트로미노) 종류: I, J, L, O, S, T, Z (총 7가지 형태)
- 블록은 화면 상단 중앙에서 생성되어 주기적으로 한 칸씩 아래로 떨어짐

[조작 방법]
- 좌/우 방향키: 블록을 좌/우로 1칸씩 이동
- 위 방향키: 블록을 90도 회전
- 아래 방향키: 블록을 빠르게 아래로 내림

[핵심 규칙]
- 블록이 바닥이나 다른 블록에 닿으면 그 자리에 고정됨
- 블록이 고정된 후, 가로로 한 줄이 꽉 차면 해당 줄이 삭제되고 위의 블록들이 아래로 내려옴
- 고정된 블록이 게임 보드 맨 위(천장)에 닿으면 'Game Over' 알림을 띄우고 게임을 멈춤

게임 보드가 바로 나오지 않고, 가장 먼저 '시작 화면'이 나타나도록 해줘.
시작 화면 중앙에는 '사용자 이름'을 입력할 수 있는 텍스트 입력창과 '게임 시작' 버튼을 만들어 줘.
시작 화면 맨 하단에는 "과목명: AI코딩을 활용한 창의적 앱개발, 학과: 신소재공학과, 이름: 노현우를 텍스트로 고정해서 보여줘.
사용자가 '게임 시작' 버튼을 누르면 시작 화면이 부드럽게 사라지고, 게임 보드가 나타나며 게임이 시작되도록 연결해 줘.

RHO TETRIS 라는 글짜로 변경해줘
	
완성된 줄이 삭제될 때마다 클리어 횟수를 1씩 카운트해 줘. 화면에 카운트를 표시해주는 것도 잊지마
완성된 줄 삭제 카운트가 총 '3개'에 도달하면, 즉시 "게임 클리어!" 또는 "게임 종료" 알림을 띄우고 게임을 완전히 멈춰줘.
블록이 게임 보드 맨 아래 바닥에 닿아서 'Game Over'가 되는 기존의 패배 조건은 그대로 유지해 줘

플레이 타임을 측정하는 '타이머 기능'을 추가해 줘.
게임 화면 상단 한쪽에 현재 플레이 시간을 '분:초' (예: 01:30, 00:45) 형태로 실시간 표시해 줘.
타이머는 시작 화면에서 '게임 시작' 버튼을 누르는 순간에 시작해.
게임이 종료되는 순간(완성된 줄 3개 삭제로 인한 클리어, 또는 블록이 바닥에 닿아 Game Over 되는 상황 모두 포함) 타이머시간을 뭠춰줘
게임 종료 시 나타나는 알림창에 "최종 플레이 시간: OO분 OO초"를 함께 띄워줘.

게임 화면 왼쪽 측면에 일시정지 버튼을 추가해 줘.
일시정지 버튼을 누르면 
1. 측정 중이던 타이머(분:초)가 일시적으로 멈춰 
2. 모든 키보드 조작(이동, 회전 등)이 작동하지 않도록 차단해
3. 화면 중앙에 "일시정지" 라는 텍스트와 함께 '다시 시작" 버튼을 띄워 줘.
4. '다시 시작' 버튼을 누르면 멈췄던 블록의 움직임과 타이머가 다시 이어지고, 조작 키도 다시 활성화되도록 구현해 줘.

일시정지후에 다시시작버튼 옆에 게임을 리셋하고 재시작하는 버튼도 만들어줘

일시정지후 다시 시작 재시작 버튼 아래에 게임을 종료할 수 있는 버튼을 추가해줘

'다시하기'의 기능을 '게임종료' 기능으로 바꿔주고 '게임종료' 버튼은 없애줘

'게임종료' 버튼의 이름을'다시 시작'으로 바꿔줘

https://docs.google.com/spreadsheets/d/1xKIjmqrCg4NqsXgH4XqNil2G7YE2Ztkx-cXX9p2NGLc/edit?usp=sharing
테트리스 게임이 성공적으로 완료되었을 때 사용자 이름과 성공 시간을 위 링크에 저장하는 스크립트 코드를 만들어줘
timestamp finish time은 시간이 기록되도록 하고 name에는 사용자가 기록되도록 해줘

https://script.google.com/macros/s/AKfycbyZD53vlhVnGrlAODU5HOu4xKdapzIhLwCXJ26VrHsw2a1DijwJ-Nw3bfgg_9HaYQdd/exec
웹앱 URL을 이용해서 게임 정보가 저장되도록 기능을 수정해줘

게임이 종료된후 기록이구글 시트의 name 과 finish time이 반대로 기재되어 나오고있어 바꿔줘

https://script.google.com/macros/s/AKfycbwfMu5Caus9yEVlGkucwM-XnWwnRxXTS_9vpz021_CCFCJqAl-LcbmpacnlVVwXjEqV1w/exec
적용해줘

게임을 성공하면 성공화면에 구글 시트에서 사용자 이름과 종료시간을 가져와서 시간이 낮은 순서 TOP3를 보여주는 기능을 추가해줘

https://script.google.com/macros/s/AKfycbyjTTTnyaFHAtPmShxTztY_-aqBY6OS_qtCYOV3jo7wjyAebSnOl6or4lZD-eY4l1-A8g/exec 
수정 부탁할게

블럭이 회전시에도 아래로 내려가도록 만들어줘

https://script.google.com/macros/s/AKfycbwPy7z6ujzqjeU7jpm3kmP50BAdcWlH8BJLHmlpsetGT7vyoC-hQqjbO9OUfSkhZwfovg/exec
위 웹앱 URL을 .env.local 파일에 저장하고 연동해줘

게임중에 score부분을 없애주고 현재 순위 1,2,3등을 구글 스프레드시트에서 가져와 보여줘
게임 시작전 메인 화면 하단에도 현재 순위 1,2,3등을 구글 스페리드시트에서 가져와 보여줘

메인 화면의 크기를 키워줘

게임 시작전 creative app design porrfolo를 지워주고 developer 대신 이름으로 바꿔줘

git config --global user.email "rhohyun01@gmailc.om"              
git config --global user.name "rhohyun01-prog"                 

git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/rhohyun01-prog/tetris01.git
git push -u origin main

깃허브에 연동해줘