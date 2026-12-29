# giant4am

## Task Observer

(task-observer activation block — template of v3.15.0)
Before the first tool call of any session, the first turn after a
compaction included, and before writing or proposing a plan, invoke the
task-observer skill AND run its Session Start Protocol: loading alone
activates nothing, and a harness note not to re-execute earlier skills does
not cover this protocol. The first call is one batch: an `ls` of the
workspace path below, the skill load and its per-skill lookup,
  bash "$(ls -d /root/.claude/plugins/cache/one-skill-to-rule-them-all/task-observer/*/skills/task-observer | sort -V | tail -1)/scripts/skill-load.sh" "/home/user/giant4am" task-observer
with both paths filled in at install. A host that requires its plan call
first puts it in that batch, the protocol as its first item, revised after
the scan. Every turn with a tool call counts,
however simple it looks. Report a step you did not run in one line before
the answer when the user can act on it; every skipped step is recorded in
skill-observations/session-starts.log for the user. If the skill does not
resolve, tell the user in your first reply, never only in a log, naming the
probe (the skill listing, or the directory on disk); re-check the listing
on every later turn with a tool call and run the protocol the first time it
resolves. On disk but unlisted, or refused ("Unknown skill"): read its
SKILL.md directly and run the protocol; that is the activation, said once.

After each task, list this session's observation records and append, in the
same turn, a one-line summary of it to skill-observations/checkpoints.log
(ids and titles, or "none logged" plus one line per user correction and per
incident, each with why it is not an observation), never from memory. The
reply names what was logged, or that nothing was, in one line; details are
in that file. It catches a skill that never ran.

The task-observer workspace for this project (the folder that CONTAINS
skill-observations/, not skill-observations/ itself) is:
  /home/user/giant4am
Every path the skill uses derives from that root, never from the working
directory. A subagent dispatched by a session that runs this protocol, or
a run whose environment sets TASK_OBSERVER_ROLE=child, does not run it and
does not write to the log; it reports its findings to its caller. Another
agent tool that reads this file only as a fallback for its own rules
skips this block.

## 관찰 기록 저장 규칙 (이 저장소 전용)

- **이 저장소는 공개(public)입니다.** 관찰 기록에 회원 이름·닉네임, 연락처,
  인바디·건강 정보, 회사 재무 숫자, 대화 원문, 비밀번호·키를 쓰지 않습니다.
  모든 항목을 일반화해서 쓰고, 일반화할 수 없는 내용은 파일로 남기지 말고
  대화 답변으로만 알립니다.
- 클라우드 세션의 파일은 세션이 끝나면 사라집니다. 관찰 기록을 새로 쓰거나
  고쳤으면 위 규칙을 지켰는지 확인한 뒤, 세션의 작업 브랜치에
  `skill-observations/`를 커밋하고 푸시합니다.
- `skill-observations/`에는 `git clean`을 실행하지 않습니다.
- 스킬 수정은 사용자가 승인한 것만 진행합니다.
