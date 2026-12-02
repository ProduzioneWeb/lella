-- Run manually in a NON-PRODUCTION project after supabase.sql.
-- This test is transaction-scoped; it rolls back all fixtures.
begin;
do $$
declare result text; i integer; n integer;
begin
  assert not has_table_privilege('anon', 'public.waitlist', 'SELECT');
  assert not has_table_privilege('authenticated', 'public.waitlist', 'SELECT');
  assert not has_function_privilege('anon', 'public.join_waitlist(text,text,text,text,text)', 'EXECUTE');
  assert has_function_privilege('service_role', 'public.join_waitlist(text,text,text,text,text)', 'EXECUTE');
  result := public.join_waitlist('lella-smoke@example.invalid', 'personal', 'Smoke test', repeat('a',64), 'test-v1');
  assert result = 'ok';
  result := public.join_waitlist('lella-smoke@example.invalid', 'personal', null, repeat('a',64), 'test-v1');
  assert result = 'ok';
  select count(*) into n from public.waitlist where email = 'lella-smoke@example.invalid';
  assert n = 1;
  for i in 3..5 loop
    result := public.join_waitlist('lella-smoke@example.invalid', 'personal', null, repeat('a',64), 'test-v1');
    assert result = 'ok';
  end loop;
  result := public.join_waitlist('lella-smoke@example.invalid', 'personal', null, repeat('a',64), 'test-v1');
  assert result = 'limited';
end;
$$;
rollback;
