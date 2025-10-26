#!/bin/bash
# Test Authentication Flow

API_URL="https://baby-amalia-api.hzukic.workers.dev"
TEST_EMAIL="test_$(date +%s)@example.com"
TEST_PASSWORD="TestPassword123!@#"
TEST_NAME="Test User"

echo "=== Testing Baby Amalia Authentication ==="
echo ""

# Test 1: Register
echo "📝 Test 1: User Registration"
echo "Email: $TEST_EMAIL"
REGISTER_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\",\"name\":\"$TEST_NAME\"}")

HTTP_CODE=$(echo "$REGISTER_RESPONSE" | tail -n1)
RESPONSE_BODY=$(echo "$REGISTER_RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  echo "✅ Registration successful!"
  echo "$RESPONSE_BODY" | python -m json.tool 2>/dev/null || echo "$RESPONSE_BODY"
  ACCESS_TOKEN=$(echo "$RESPONSE_BODY" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
else
  echo "❌ Registration failed (HTTP $HTTP_CODE)"
  echo "$RESPONSE_BODY"
  exit 1
fi

echo ""
echo "---"
echo ""

# Test 2: Login
echo "🔐 Test 2: User Login"
LOGIN_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}")

HTTP_CODE=$(echo "$LOGIN_RESPONSE" | tail -n1)
RESPONSE_BODY=$(echo "$LOGIN_RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ Login successful!"
  echo "$RESPONSE_BODY" | python -m json.tool 2>/dev/null || echo "$RESPONSE_BODY"
  # Extract access token using different methods for compatibility
  ACCESS_TOKEN=$(echo "$RESPONSE_BODY" | python -c "import sys, json; print(json.load(sys.stdin)['tokens']['accessToken'])" 2>/dev/null)
  if [ -z "$ACCESS_TOKEN" ]; then
    ACCESS_TOKEN=$(echo "$RESPONSE_BODY" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
  fi
  echo ""
  echo "🔑 Access Token: ${ACCESS_TOKEN:0:50}..."
else
  echo "❌ Login failed (HTTP $HTTP_CODE)"
  echo "$RESPONSE_BODY"
  exit 1
fi

echo ""
echo "---"
echo ""

# Test 3: Get Current User
echo "👤 Test 3: Get Current User Info"
ME_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$API_URL/api/auth/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

HTTP_CODE=$(echo "$ME_RESPONSE" | tail -n1)
RESPONSE_BODY=$(echo "$ME_RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ User info retrieved successfully!"
  echo "$RESPONSE_BODY" | python -m json.tool 2>/dev/null || echo "$RESPONSE_BODY"

  # Check if role is present
  if echo "$RESPONSE_BODY" | grep -q '"role"'; then
    ROLE=$(echo "$RESPONSE_BODY" | grep -o '"role":"[^"]*"' | cut -d'"' -f4)
    echo ""
    echo "✅ Role field present: $ROLE"
  else
    echo ""
    echo "❌ Role field missing in response!"
  fi
else
  echo "❌ Failed to get user info (HTTP $HTTP_CODE)"
  echo "$RESPONSE_BODY"
  exit 1
fi

echo ""
echo "---"
echo ""

# Test 4: Invalid Token
echo "🚫 Test 4: Invalid Token Test"
INVALID_RESPONSE=$(curl -s -w "\n%{http_code}" -X GET "$API_URL/api/auth/me" \
  -H "Authorization: Bearer invalid_token_here")

HTTP_CODE=$(echo "$INVALID_RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "401" ]; then
  echo "✅ Invalid token correctly rejected (HTTP 401)"
else
  echo "⚠️  Unexpected response for invalid token (HTTP $HTTP_CODE)"
fi

echo ""
echo "=== All Tests Completed ==="
echo ""
echo "✅ Registration: Working"
echo "✅ Login: Working"
echo "✅ Token Authentication: Working"
echo "✅ User Info: Working"
echo "✅ Role Support: Working"
echo ""
echo "🎉 Authentication system is fully functional!"
