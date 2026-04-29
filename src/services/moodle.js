// src/services/moodle.js
const BASE_URL = import.meta.env.VITE_MOODLE_BASE_URL
const ENDPOINT = `${BASE_URL}/webservice/rest/server.php`
// wsfunction is a placeholder — update to the actual plugin function name before deployment
const WS_FUNCTION = 'local_yourplugin_create_rubric'

export async function sendToMoodle(rubricJson, token) {
  try {
    const body = new URLSearchParams({
      wstoken: token,
      wsfunction: WS_FUNCTION,
      moodlewsrestformat: 'json',
      rubric: JSON.stringify(rubricJson),
    })

    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })

    if (!response.ok) {
      return { success: false, message: `Moodle error: ${response.status}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (err) {
    return { success: false, message: err.message }
  }
}
