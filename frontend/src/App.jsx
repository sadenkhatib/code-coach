import { useState } from 'react';
import './App.css';
import { getWorkoutPlan } from './api/workoutApi';
import WorkoutLogger from './components/WorkoutLogger';
import ProgressView from './components/ProgressView';

const GOAL_MAP = {
  'Hypertrophy': 'hypertrophy',
  'Strength':    'strength',
  'Fat Loss':    'fat loss',
};

const GOALS = [
  { label: 'Hypertrophy', desc: 'Build muscle size' },
  { label: 'Strength',    desc: 'Lift heavier, fewer reps' },
  { label: 'Fat Loss',    desc: 'Burn more, keep muscle' },
];

// Competition plate colours, cycled across training days
const PLATES = ['red', 'blue', 'yellow', 'green'];

function App() {
  const [activeTab, setActiveTab] = useState('plan');

  // Plan generator state
  const [goal, setGoal]       = useState('');
  const [days, setDays]       = useState('');
  const [plan, setPlan]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  // Logger state — set when user clicks "Log This Day"
  const [loggerExercises, setLoggerExercises] = useState(null);
  const [loggerGoal, setLoggerGoal]           = useState('');

  async function fetchPlan() {
    setError(null);
    setPlan(null);
    if (!goal || !days) {
      setError('Please choose a goal and number of days.');
      return;
    }
    setLoading(true);
    try {
      const payloadGoal = GOAL_MAP[goal] ?? goal;
      const result = await getWorkoutPlan(payloadGoal, Number(days));
      setPlan(result);
    } catch (e) {
      setError(e.message || 'Failed to fetch workout plan');
    } finally {
      setLoading(false);
    }
  }

  function openLogger(dayExercises) {
    setLoggerExercises(dayExercises);
    setLoggerGoal(plan.goal);
    setActiveTab('log');
  }

  function handleLogComplete() {
    setLoggerExercises(null);
    setLoggerGoal('');
    setActiveTab('progress');
  }

  function handleLogCancel() {
    setLoggerExercises(null);
    setLoggerGoal('');
    setActiveTab('plan');
  }

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <h1 className="wordmark">CodeCoach</h1>
          <p className="tagline">Plan your training week, log every lift, and know what to load next time.</p>
        </div>
        <Barbell />
      </header>

      {/* Tab Navigation */}
      <nav className="tabs" aria-label="Sections">
        <button
          className={`tab ${activeTab === 'plan' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('plan')}
        >
          Plan
        </button>
        <button
          className={`tab ${activeTab === 'log' ? 'tab-active' : ''}`}
          onClick={() => {
            if (!loggerExercises && plan) {
              // default to first day if no specific day chosen
              openLogger(plan.plan[0].exercises);
            } else {
              setActiveTab('log');
            }
          }}
          disabled={!plan && activeTab !== 'log'}
          title={!plan ? 'Generate a plan first' : undefined}
        >
          Log session
        </button>
        <button
          className={`tab ${activeTab === 'progress' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('progress')}
        >
          Progress
        </button>
      </nav>

      {/* ── Generate Plan ── */}
      {activeTab === 'plan' && (
        <>
          <section className="panel planner">
            <fieldset className="field">
              <legend className="field-label">What are you training for?</legend>
              <div className="goal-options">
                {GOALS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    className={`goal-option ${goal === g.label ? 'is-selected' : ''}`}
                    aria-pressed={goal === g.label}
                    onClick={() => setGoal(g.label)}
                  >
                    <span className="goal-name">{g.label}</span>
                    <span className="goal-desc">{g.desc}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend className="field-label">Days per week</legend>
              <div className="day-options">
                {[1, 2, 3, 4, 5, 6].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`day-option ${days === String(d) ? 'is-selected' : ''}`}
                    aria-pressed={days === String(d)}
                    aria-label={`${d} ${d === 1 ? 'day' : 'days'} per week`}
                    onClick={() => setDays(String(d))}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </fieldset>

            <button
              className="btn-primary"
              onClick={fetchPlan}
              disabled={loading || !goal || !days}
              title={!goal || !days ? 'Choose both goal and days' : undefined}
            >
              {loading ? 'Building your plan…' : 'Build my plan'}
            </button>
          </section>

          {error && <p className="error">{error}</p>}

          {plan && (
            <section className="plan-display">
              <div className="plan-heading">
                <h2>Your {plan.plan.length}-day {goal.toLowerCase()} week</h2>
                {plan.note && <p className="plan-note">{plan.note}</p>}
              </div>
              <div className="day-grid">
                {plan.plan.map((day, di) => (
                  <article key={day.day} className={`day day-${PLATES[di % PLATES.length]}`}>
                    <div className="day-header">
                      <div>
                        <span className="day-name">{day.day}</span>
                        <h3>{day.focus}</h3>
                      </div>
                      <button
                        className="btn-log-day"
                        onClick={() => openLogger(day.exercises)}
                      >
                        Log this day
                      </button>
                    </div>
                    <ul>
                      {day.exercises.map((ex, idx) => (
                        <li key={idx}>
                          <span className="ex-name">{ex.exercise}</span>
                          <span className="ex-scheme">{ex.sets} × {ex.reps}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Log Session ── */}
      {activeTab === 'log' && (
        <>
          {loggerExercises ? (
            <WorkoutLogger
              exercises={loggerExercises}
              goal={loggerGoal}
              onComplete={handleLogComplete}
              onCancel={handleLogCancel}
            />
          ) : (
            <div className="panel empty-state">
              <p>Build a plan first, then choose <strong>Log this day</strong> on any workout to record your lifts.</p>
              <button className="btn-primary" onClick={() => setActiveTab('plan')}>Build a plan</button>
            </div>
          )}
        </>
      )}

      {/* ── Progress ── */}
      {activeTab === 'progress' && <ProgressView />}
    </div>
  );
}

/* Decorative loaded barbell — plates ordered heaviest (inside) to lightest (outside). */
function Barbell() {
  const plates = ['red', 'blue', 'yellow', 'green'];
  return (
    <div className="barbell" aria-hidden="true">
      <div className="sleeve sleeve-left">
        {[...plates].reverse().map((c, i) => <span key={c} className={`plate plate-${c}`} style={{ '--i': plates.length - 1 - i }} />)}
        <span className="collar" />
      </div>
      <div className="bar" />
      <div className="sleeve sleeve-right">
        <span className="collar" />
        {plates.map((c, i) => <span key={c} className={`plate plate-${c}`} style={{ '--i': i }} />)}
      </div>
    </div>
  );
}

export default App;
