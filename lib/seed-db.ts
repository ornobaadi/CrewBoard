import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing env vars. Please check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const DEMO_PASSWORD = 'demo1234';

const demoUsers = [
  { email: 'admin@demo.com', name: 'Jonathan', role: 'admin', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80' },
  { email: 'pm@demo.com', name: 'Project Manager', role: 'project_manager', avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80' },
  { email: 'member@demo.com', name: 'Team Member', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80' },
  { email: 'david@demo.com', name: 'David Smith', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { email: 'liam@demo.com', name: 'Liam Brown', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
  { email: 'ethan@demo.com', name: 'Ethan Garcia', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=150&auto=format&fit=crop&q=80' },
  { email: 'noah@demo.com', name: 'Noah Wilson', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80' },
  { email: 'mason@demo.com', name: 'Mason Lee', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80' },
  { email: 'ave@demo.com', name: 'Ave Martinez', role: 'team_member', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' }
];

async function seed() {
  console.log('Starting Supabase Seeding...');

  // 1. Create or get profiles
  const profileIdMap: Record<string, string> = {};

  for (const user of demoUsers) {
    console.log(`Setting up user: ${user.email}`);
    // Check if user already exists in auth
    const { data: searchUser } = await supabase.auth.admin.listUsers();
    let authUser = searchUser?.users.find((u) => u.email === user.email);

    if (!authUser) {
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: user.name }
      });

      if (createError) {
        console.error(`Error creating user ${user.email}:`, createError.message);
        continue;
      }
      authUser = newUser.user;
    }

    if (authUser) {
      profileIdMap[user.email] = authUser.id;
      // Update profiles entry (trigger creates it, but we update role, name, and avatar)
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: user.name,
          role: user.role,
          avatar_url: user.avatar
        })
        .eq('id', authUser.id);

      if (profileError) {
        console.error(`Error updating profile for ${user.email}:`, profileError.message);
      }
    }
  }

  console.log('Profiles setup finished.');

  // Check if we can continue (do table checks)
  const { error: tableCheck } = await supabase.from('projects').select('id').limit(1);
  if (tableCheck && tableCheck.code === 'PGRST205') {
    console.error('\n[ERROR] Database tables do not exist in the schema cache.');
    console.error('Please run the SQL schema in your Supabase SQL Editor first, then run this seed script again!\n');
    return;
  }

  // 2. Create projects
  console.log('Setting up projects...');
  // Clear old projects (cascades to tasks, project_members)
  await supabase.from('projects').delete().neq('id', '00000000-0000-0000-0000-000000000000');

  const projectsToInsert = [
    { name: 'SamCart Web Design', description: 'Design updates and landing page optimized for high conversion rates.', deadline: '2026-12-10', status: 'active', created_by: profileIdMap['admin@demo.com'] },
    { name: 'InstaSupply App Design', description: 'Inventory management dashboard and iOS/Android app UI design.', deadline: '2026-12-25', status: 'active', created_by: profileIdMap['admin@demo.com'] },
    { name: 'Kuppl Dashboard Design', description: 'Refined statistics board and customer relationship panel design.', deadline: '2027-01-16', status: 'active', created_by: profileIdMap['admin@demo.com'] }
  ];

  const { data: insertedProjects, error: projectError } = await supabase
    .from('projects')
    .insert(projectsToInsert)
    .select();

  if (projectError) {
    console.error('Error inserting projects:', projectError.message);
    return;
  }

  const projectMap: Record<string, string> = {};
  insertedProjects?.forEach((p) => {
    projectMap[p.name] = p.id;
  });

  console.log('Projects created successfully.');

  // 3. Add members to projects
  console.log('Setting up project members...');
  const membersToInsert: any[] = [];
  
  // Assign all members to SamCart
  Object.values(profileIdMap).forEach((profileId) => {
    membersToInsert.push({ project_id: projectMap['SamCart Web Design'], profile_id: profileId });
  });

  // Assign some to InstaSupply
  const instaMembers = ['admin@demo.com', 'pm@demo.com', 'ethan@demo.com', 'mason@demo.com'];
  instaMembers.forEach((email) => {
    if (profileIdMap[email]) {
      membersToInsert.push({ project_id: projectMap['InstaSupply App Design'], profile_id: profileIdMap[email] });
    }
  });

  // Assign some to Kuppl
  const kupplMembers = ['admin@demo.com', 'pm@demo.com', 'noah@demo.com', 'ave@demo.com'];
  kupplMembers.forEach((email) => {
    if (profileIdMap[email]) {
      membersToInsert.push({ project_id: projectMap['Kuppl Dashboard Design'], profile_id: profileIdMap[email] });
    }
  });

  const { error: membersError } = await supabase.from('project_members').insert(membersToInsert);
  if (membersError) {
    console.error('Error inserting project members:', membersError.message);
  } else {
    console.log('Project members assigned.');
  }

  // 4. Create tasks
  console.log('Setting up tasks...');
  const tasksToInsert = [
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Analyze competitor strategies',
      description: 'Review competitors landing pages, hero sections, and value propositions.',
      assigned_to: profileIdMap['david@demo.com'],
      due_date: '2026-11-15',
      priority: 'medium',
      status: 'completed',
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Develop blog post strategy',
      description: 'Create a content calendar and keyword research checklist.',
      assigned_to: profileIdMap['liam@demo.com'],
      due_date: '2026-11-30',
      priority: 'low',
      status: 'in_progress', // Displayed as On progress
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Design homepage layout',
      description: 'Sketch out mid-fidelity wireframes and gather initial feedback.',
      assigned_to: profileIdMap['ethan@demo.com'],
      due_date: '2026-12-10',
      priority: 'high',
      status: 'todo', // Map to Todo, frontend will style priority/status beautifully (displayed as On review or we will add custom meta)
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Plan Instagram campaign',
      description: 'Draft the post copy and design layouts for holiday season ads.',
      assigned_to: profileIdMap['david@demo.com'],
      due_date: '2026-12-20',
      priority: 'high',
      status: 'in_progress', // Displayed as On progress
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Create user authentication flow',
      description: 'Set up login, signup, password resets, and user roles logic.',
      assigned_to: profileIdMap['ethan@demo.com'],
      due_date: '2026-12-30',
      priority: 'medium',
      status: 'todo', // Displayed as Not started
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['Kuppl Dashboard Design'],
      title: 'Create brand guidelines',
      description: 'Formulate color palettes, font weights, and icon usage rules.',
      assigned_to: profileIdMap['noah@demo.com'],
      due_date: '2027-01-10',
      priority: 'high',
      status: 'todo', // We will render this nicely
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['Kuppl Dashboard Design'],
      title: 'Finalize UI components',
      description: 'Refine buttons, badges, selectors, tables, and dropdowns.',
      assigned_to: profileIdMap['noah@demo.com'],
      due_date: '2027-01-20',
      priority: 'high',
      status: 'in_progress', // Displayed as On progress
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['Kuppl Dashboard Design'],
      title: 'Conduct user feedback sessions',
      description: 'Test the designs with a small sample of target users.',
      assigned_to: profileIdMap['ave@demo.com'],
      due_date: '2027-01-31',
      priority: 'low',
      status: 'completed',
      created_by: profileIdMap['admin@demo.com']
    },
    {
      project_id: projectMap['SamCart Web Design'],
      title: 'Conduct website audit for SEO',
      description: 'Find broken links, slow pages, and missing meta descriptions.',
      assigned_to: profileIdMap['liam@demo.com'],
      due_date: '2027-02-10',
      priority: 'medium',
      status: 'todo', // Displayed as Not started
      created_by: profileIdMap['admin@demo.com']
    }
  ];

  const { error: taskError } = await supabase.from('tasks').insert(tasksToInsert);
  if (taskError) {
    console.error('Error inserting tasks:', taskError.message);
  } else {
    console.log('Tasks inserted successfully.');
  }

  // 5. Create activity logs
  console.log('Setting up activity logs...');
  const logsToInsert = [
    { actor_id: profileIdMap['david@demo.com'], action: 'started_task', entity_type: 'task', entity_name: 'Analyze competitor strategies', created_at: new Date(Date.now() - 3600000 * 2).toISOString() }, // 2 hours ago
    { actor_id: profileIdMap['liam@demo.com'], action: 'completed_task', entity_type: 'task', entity_name: 'Develop blog post strategy', created_at: new Date(Date.now() - 3600000 * 4).toISOString() }, // 4 hours ago
    { actor_id: profileIdMap['ethan@demo.com'], action: 'completed_task', entity_type: 'task', entity_name: 'Design homepage layout', created_at: new Date(Date.now() - 3600000 * 6).toISOString() }, // 6 hours ago
    { actor_id: profileIdMap['noah@demo.com'], action: 'reviewed_task', entity_type: 'task', entity_name: 'Create brand guidelines', created_at: new Date(Date.now() - 3600000 * 24).toISOString() }, // 1 day ago
    { actor_id: profileIdMap['mason@demo.com'], action: 'canceled_task', entity_type: 'task', entity_name: 'Setup server configurations', created_at: new Date(Date.now() - 3600000 * 26).toISOString() }, // 1.1 days ago
    { actor_id: profileIdMap['ave@demo.com'], action: 'blocked_task', entity_type: 'task', entity_name: 'Conduct user feedback sessions', created_at: new Date(Date.now() - 3600000 * 28).toISOString() } // 1.2 days ago
  ];

  const { error: logError } = await supabase.from('activity_log').insert(logsToInsert);
  if (logError) {
    console.error('Error inserting activity logs:', logError.message);
  } else {
    console.log('Activity logs inserted successfully.');
  }

  console.log('\nSeeding Completed Successfully! 🚀');
}

seed().catch(console.error);
