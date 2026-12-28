"""
SkillBridge AI - End-to-End API Test Suite
Run: python test_api.py
"""
import urllib.request
import json
import sys

BASE = 'http://127.0.0.1:8000'
results = []


def req(method, path, data=None, token=None):
    url = BASE + path
    body = json.dumps(data).encode() if data else None
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    r = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body = e.read()
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, {'detail': body.decode(errors='replace')}


def test(name, status, data, expect_status=200):
    if isinstance(expect_status, int):
        expect_status = [expect_status]
    ok = status in expect_status
    symbol = 'PASS' if ok else 'FAIL'
    results.append((name, ok, status))
    print(f'  [{symbol}] {name} (HTTP {status})')
    return data


print('\n=== SkillBridge AI End-to-End Tests ===\n')

# 1. Health
print('--- Server Health ---')
s, d = req('GET', '/health')
test('Health check', s, d, 200)

# 2. Register users
print('\n--- User Registration ---')
s, d = req('POST', '/api/auth/register', {
    'full_name': 'Alice Volunteer',
    'email': 'alice_test@skillbridge.dev',
    'password': 'test1234',
    'location': 'Mumbai',
    'bio': 'Python developer and data analyst'
})
test('Register volunteer (Alice)', s, d, [200, 201, 400])

s, d = req('POST', '/api/auth/register', {
    'full_name': 'Bob Requester',
    'email': 'bob_test@skillbridge.dev',
    'password': 'test1234',
    'location': 'Delhi',
    'bio': 'Computer science student'
})
test('Register requester (Bob)', s, d, [200, 201, 400])

# 3. Login
print('\n--- Authentication ---')
s, d = req('POST', '/api/auth/login', {'email': 'alice_test@skillbridge.dev', 'password': 'test1234'})
test('Login Alice', s, d, 200)
alice_token = d.get('access_token', '')

s, d = req('POST', '/api/auth/login', {'email': 'bob_test@skillbridge.dev', 'password': 'test1234'})
test('Login Bob', s, d, 200)
bob_token = d.get('access_token', '')

# Verify /me endpoint
s, d = req('GET', '/api/auth/me', token=alice_token)
test('Get current user (me)', s, d, 200)
print(f'       Logged in as: {d.get("full_name")}')

# 4. Skills
print('\n--- Skills ---')
s, d = req('GET', '/api/skills')
test('List all skills', s, d, 200)
skill_id = d[0]['id'] if d else 1
skill_name = d[0]['name'] if d else 'Unknown'
print(f'       {len(d)} skills available. Using: "{skill_name}" (id={skill_id})')

s, d = req('GET', '/api/skills/categories')
test('List categories', s, d, 200)
print(f'       {len(d.get("categories", []))} categories')

# 5. Alice adds skill to profile
print('\n--- Skill Profile ---')
if alice_token and skill_id:
    s, d = req('POST', f'/api/users/me/skills/{skill_id}', token=alice_token)
    test('Alice adds skill to profile', s, d, 200)
    print(f'       Alice now has {len(d.get("skills", []))} skill(s)')

# Add a second skill for better matching
if alice_token and len(d.get('skills', [])) < 3:
    s2, d2 = req('GET', '/api/skills')
    if len(d2) > 1:
        req('POST', f'/api/users/me/skills/{d2[1]["id"]}', token=alice_token)

# 6. Create help request
print('\n--- Help Requests ---')
request_id = None
if bob_token and skill_id:
    s, d = req('POST', '/api/requests', {
        'title': 'Need Python and data analysis help for college project',
        'description': 'I am struggling with pandas DataFrames and matplotlib visualizations. Need a tutor to walk me through data cleaning and chart creation.',
        'location': 'Delhi',
        'urgency': 'normal',
        'skill_id': skill_id
    }, token=bob_token)
    test('Post help request', s, d, [200, 201])
    request_id = d.get('id')
    print(f'       Request id={request_id}, status={d.get("status")}')

# 7. List requests
s, d = req('GET', '/api/requests?status=open')
test('List open requests', s, d, 200)
print(f'       {len(d)} open request(s)')

# 8. AI Matching
print('\n--- AI Matching ---')
if bob_token and request_id:
    s, d = req('GET', f'/api/matching/{request_id}', token=bob_token)
    test('AI volunteer matching', s, d, 200)
    print(f'       Found {len(d)} volunteer match(es)')
    if d:
        top = d[0]
        print(f'       Top match: {top.get("volunteer_name")} (score={top.get("match_score")})')

# 9. Alice accepts / volunteers
print('\n--- Task Workflow ---')
if alice_token and request_id:
    s, d = req('POST', f'/api/requests/{request_id}/accept', token=alice_token)
    test('Alice accepts request (volunteers)', s, d, 200)
    print(f'       Request status: {d.get("status")}')

# 10. Dual confirmation
if bob_token and request_id:
    s, d = req('POST', f'/api/requests/{request_id}/confirm', token=bob_token)
    test('Bob confirms completion', s, d, 200)

if alice_token and request_id:
    s, d = req('POST', f'/api/requests/{request_id}/confirm', token=alice_token)
    test('Alice confirms completion', s, d, 200)
    final_status = d.get('status')
    print(f'       Final task status: {final_status}')
    assert final_status == 'completed', f'Expected completed, got {final_status}'

# 11. Portfolio
print('\n--- Community Impact Portfolio ---')
if alice_token:
    s, d = req('GET', '/api/contributions/portfolio', token=alice_token)
    test('Alice portfolio', s, d, 200)
    print(f'       Tasks completed: {d.get("total_tasks_completed")}')
    print(f'       People helped: {d.get("people_assisted")}')
    print(f'       Categories: {d.get("categories")}')

# 12. Badges
print('\n--- Achievement Badges ---')
s, d = req('GET', '/api/badges/definitions')
test('List badge definitions', s, d, 200)
print(f'       {len(d)} badge types defined')

if alice_token:
    s, d = req('GET', '/api/badges/mine', token=alice_token)
    test('Alice earned badges', s, d, 200)
    print(f'       Alice earned: {len(d)} badge(s)')
    for b in d[:3]:
        name = b["badge_def"]["name"]
        tier = b["badge_def"]["tier"]
        print(f'         - [{tier}] {name}')

# 13. Feedback
print('\n--- Beneficiary Feedback ---')
if bob_token:
    s, d = req('GET', '/api/contributions/pending-feedback', token=bob_token)
    test('Pending feedback list', s, d, 200)
    print(f'       Bob has {len(d)} pending feedback(s)')
    if d:
        contrib_id = d[0]['id']
        s2, d2 = req('POST', f'/api/contributions/{contrib_id}/feedback',
                     {'rating': 5, 'text': 'Alice was incredibly helpful and patient!'}, token=bob_token)
        test('Submit 5-star feedback', s2, d2, 200)
        print(f'       Rating: {d2.get("feedback_rating")}/5')

# 14. Skill Recommendations
print('\n--- AI Skill Recommendations ---')
if alice_token:
    s, d = req('GET', '/api/recommendations', token=alice_token)
    test('Skill growth recommendations', s, d, 200)
    print(f'       {len(d)} recommendation(s) generated')
    for rec in d[:3]:
        print(f'         - {rec["skill"]["name"]}: {rec["reason"][:60]}...')

# 15. Community Analytics
print('\n--- Community Analytics ---')
s, d = req('GET', '/api/analytics/community')
test('Community analytics', s, d, 200)
print(f'       Total requests: {d.get("total_requests")}')
print(f'       Open requests: {d.get("open_requests")}')
print(f'       Completed: {d.get("completed_requests")}')
print(f'       Volunteers: {d.get("total_volunteers")}')
print(f'       Contributions: {d.get("total_contributions")}')
print(f'       Trending skills: {d.get("trending_skills")}')
print(f'       Underserved skills: {d.get("underserved_skills")}')

# Summary
print('\n' + '=' * 50)
passed = sum(1 for _, ok, _ in results if ok)
total = len(results)
failed = [(n, s) for n, ok, s in results if not ok]
print(f'RESULTS: {passed}/{total} tests passed')
if failed:
    print('FAILED:')
    for name, status in failed:
        print(f'  - {name} (HTTP {status})')
else:
    print('ALL TESTS PASSED!')
print('=' * 50)
sys.exit(0 if not failed else 1)
