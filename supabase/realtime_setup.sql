-- Realtime 활성화 (위 방법이 안 되면 이걸 따로 실행)
-- Database > Replication 페이지에서도 할 수 있습니다

ALTER PUBLICATION supabase_realtime ADD TABLE rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE game_logs;


