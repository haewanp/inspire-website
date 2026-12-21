import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ktbgotdtcinfwnuqdlfq.supabase.co'
const supabaseKey = 'sb_publishable_4AeQM487tQslvdyXhCFhEA_gyYfajVg'

export const supabase = createClient(supabaseUrl, supabaseKey)
