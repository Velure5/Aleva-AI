console.log('app.js loaded');

// Use global React and ReactDOM objects
const { useState, useEffect } = React;

// Local storage functions (no Firebase needed)
const initializeApp = (config) => ({ config });
const getAuth = (app) => null;
const getFirestore = (app) => null;
const signInWithCustomToken = (auth, token) => Promise.resolve({ user: { uid: 'local-user' } });
const signInAnonymously = (auth) => Promise.resolve({ user: { uid: 'local-user' } });
const doc = (db, path) => ({ path });
const setDoc = (docRef, data) => Promise.resolve();
const collection = (db, path) => ({ path });
const addDoc = (collectionRef, data) => Promise.resolve({ id: 'local-doc-id' });
const getDocs = (query) => Promise.resolve({ docs: [] });
const onSnapshot = (query, callback) => {
    callback({ docs: [] });
    return () => {};
};
const query = (collectionRef, ...constraints) => ({ collectionRef, constraints });
const where = (field, op, value) => ({ field, op, value });

// Placeholder for `lucide-react` icons (since it's not available in the environment)
const Loader = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="animate-spin text-pink-500"
  >
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

const Check = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-green-400"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const AlertCircle = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-red-400"
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" x2="12" y1="8" y2="12" />
    <line x1="12" x2="12.01" y1="16" y2="16" />
  </svg>
);

// Local storage configuration (no Firebase needed)
const firebaseConfig = {};
const appId = 'local-app';
const initialAuthToken = null;

// No Firebase needed
let app = { config: {} }, auth = null, db = null;
console.log('Running in local storage mode - no Firebase required');

// Data storage logic using Firestore
const saveUserData = async (userId, data) => {
    if (!db) {
        console.log('Firestore not available, data saved locally');
        // Store in localStorage as fallback
        try {
            localStorage.setItem(`aleva-data-${userId}`, JSON.stringify(data));
            console.log("Data saved to localStorage!");
        } catch (e) {
            console.error("Error saving to localStorage: ", e);
        }
        return;
    }
    try {
        const docRef = doc(db, `/artifacts/${appId}/users/${userId}/aleva-data`, 'user-profile');
        await setDoc(docRef, data);
        console.log("Document successfully written!");
    } catch (e) {
        console.error("Error writing document: ", e);
        // Fallback to localStorage
        try {
            localStorage.setItem(`aleva-data-${userId}`, JSON.stringify(data));
            console.log("Data saved to localStorage as fallback!");
        } catch (localError) {
            console.error("Error saving to localStorage: ", localError);
        }
    }
};

const getUserId = async () => {
    return new Promise((resolve) => {
        if (!auth) {
            // Generate a demo user ID if Firebase auth is not available
            const demoId = 'demo-user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
            resolve(demoId);
            return;
        }

        try {
            const unsubscribe = auth.onAuthStateChanged(user => {
                if (user) {
                    resolve(user.uid);
                } else {
                    signInAnonymously(auth).then((result) => {
                        resolve(result.user.uid);
                    }).catch((error) => {
                        console.error("Anonymous sign-in failed", error);
                        const demoId = 'demo-user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
                        resolve(demoId);
                    });
                }
                unsubscribe();
            });

            if (initialAuthToken) {
                signInWithCustomToken(auth, initialAuthToken).catch(error => {
                    console.error("Custom token sign-in failed", error);
                    signInAnonymously(auth);
                });
            }
        } catch (error) {
            console.log('Auth error, using demo user ID');
            const demoId = 'demo-user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
            resolve(demoId);
        }
    });
};

const generatePlanWithExponentialBackoff = async (prompt, schema, apiKey, retries = 5, delay = 1000) => {
    try {
        console.log('Generating plan with API key:', apiKey ? 'Provided' : 'Not provided');
        
        const payload = {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: schema
            }
        };

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API call failed with status: ${response.status}`);
        }

        const result = await response.json();
        const jsonString = result.candidates?.[0]?.content?.parts?.[0]?.text;
        return JSON.parse(jsonString);
    } catch (error) {
        if (retries > 0 && error.message.includes("API call failed with status: 429")) {
            console.warn(`API rate limit hit. Retrying in ${delay}ms...`);
            await new Promise(res => setTimeout(res, delay));
            return generatePlanWithExponentialBackoff(prompt, schema, apiKey, retries - 1, delay * 2);
        } else {
            console.error("Failed to generate plan after multiple retries:", error);
            throw error;
        }
    }
};

const planSchema = {
    type: "OBJECT",
    properties: {
        workoutPlan: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    day: { type: "STRING" },
                    exercises: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                exercise: { type: "STRING" },
                                sets: { type: "STRING" },
                                reps: { type: "STRING" },
                                notes: { type: "STRING" },
                                videoUrl: { type: "STRING" }
                            }
                        }
                    }
                }
            }
        },
        mealPlan: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    day: { type: "STRING" },
                    meals: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                type: { type: "STRING" },
                                description: { type: "STRING" }
                            }
                        }
                    }
                }
            }
        },
        nutritionTips: {
            type: "ARRAY",
            items: { type: "STRING" }
        }
    }
};

const PlanDisplay = ({ workoutPlan, mealPlan, tips }) => {
    return (
        <div className="space-y-8 mt-8 text-gray-300">
            {/* Workout Plan */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-pink-900/50">
                <h2 className="text-2xl font-bold mb-4 text-white">Your Workout Plan</h2>
                {workoutPlan.map((dayPlan, index) => (
                    <div key={index} className="mb-6">
                        <h3 className="text-lg font-semibold text-pink-300 mb-2">{dayPlan.day}</h3>
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-pink-900/50 rounded-lg overflow-hidden">
                                <thead className="bg-gray-800">
                                    <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-pink-300 uppercase tracking-wider">Exercise</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-pink-300 uppercase tracking-wider">Sets</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-pink-300 uppercase tracking-wider">Reps</th>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-pink-300 uppercase tracking-wider">Notes</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-gray-900 divide-y divide-pink-900/50">
                                    {dayPlan.exercises.map((exercise, idx) => (
                                        <tr key={idx} className="hover:bg-gray-800 transition-colors">
                                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-300">
                                                <a href={exercise.videoUrl} target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:text-pink-200 font-medium">
                                                    {exercise.exercise}
                                                </a>
                                            </td>
                                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-400">{exercise.sets}</td>
                                            <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-400">{exercise.reps}</td>
                                            <td className="px-4 py-2 whitespace-normal text-sm text-gray-400">{exercise.notes}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))}
            </div>

            {/* Meal Plan */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-pink-900/50">
                <h2 className="text-2xl font-bold mb-4 text-white">Your 7-Day Meal Plan</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {mealPlan.map((dayPlan, index) => (
                        <div key={index} className="p-4 bg-gray-800 rounded-xl border border-pink-900/50">
                            <h3 className="text-lg font-semibold text-pink-300 mb-2">{dayPlan.day}</h3>
                            <ul className="space-y-2 text-sm text-gray-400">
                                {dayPlan.meals.map((meal, idx) => (
                                    <li key={idx} className="flex items-start">
                                        <Check className="w-5 h-5 flex-shrink-0 mr-2 mt-1 text-green-400"/>
                                        <div>
                                            <span className="font-medium text-white">{meal.type}:</span> {meal.description}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>

            {/* Nutrition Tips */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-pink-900/50">
                <h2 className="text-2xl font-bold mb-4 text-white">Nutrition Tips from Aleva</h2>
                <ul className="list-disc pl-5 space-y-2 text-gray-400">
                    {tips.map((tip, index) => (
                        <li key={index}>{tip}</li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

const FormSection = ({ title, children }) => (
    <div className="bg-gray-900 p-8 rounded-2xl shadow-xl w-full max-w-2xl border border-pink-900/50">
        <h2 className="text-3xl font-bold text-center text-white mb-6" style={{
            background: 'linear-gradient(90deg, #ff69b4, #8a2be2)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
        }}>
            {title}
        </h2>
        <div className="space-y-6 text-gray-300">
            {children}
        </div>
    </div>
);

const RadioGroup = ({ label, name, options, value, onChange }) => (
    <div>
        <h3 className="text-lg font-medium text-pink-300 mb-2">{label}</h3>
        <div className="flex flex-wrap gap-4">
            {options.map((option) => (
                <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
                    <input
                        type="radio"
                        name={name}
                        value={option.value}
                        checked={value === option.value}
                        onChange={onChange}
                        className="form-radio h-5 w-5 text-pink-500 transition-colors duration-200 ease-in-out border-gray-600 bg-gray-700 focus:ring-pink-500"
                    />
                    <span className="text-gray-300 font-medium">{option.label}</span>
                </label>
            ))}
        </div>
    </div>
);

const Select = ({ label, name, options, value, onChange }) => (
    <div>
        <label htmlFor={name} className="block text-lg font-medium text-pink-300 mb-2">{label}</label>
        <select
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-600 bg-gray-700 focus:outline-none focus:ring-pink-500 focus:border-pink-500 sm:text-sm rounded-lg shadow-sm text-gray-200"
        >
            <option value="">(Optional)</option>
            {options.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
            ))}
        </select>
    </div>
);

const Input = ({ label, name, type = "text", value, onChange, placeholder = "" }) => (
    <div>
        <label htmlFor={name} className="block text-lg font-medium text-pink-300 mb-2">{label}</label>
        <input
            type={type}
            id={name}
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="mt-1 block w-full px-4 py-2 border border-gray-600 bg-gray-700 rounded-lg shadow-sm placeholder-gray-400 text-gray-200 focus:ring-pink-500 focus:border-pink-500"
        />
    </div>
);

const GradientButton = ({ onClick, children, className }) => (
    <button
        onClick={onClick}
        className={`font-bold py-3 px-8 rounded-full shadow-lg transition-transform duration-300 transform hover:scale-105 text-white ${className}`}
        style={{
            background: 'linear-gradient(45deg, #FF6B81, #FFC371)',
            transition: 'background 0.3s ease-in-out',
        }}
    >
        {children}
    </button>
);

const GradientButton2 = ({ onClick, children, className }) => (
    <button
        onClick={onClick}
        className={`font-bold py-3 px-8 rounded-full shadow-lg transition-transform duration-300 transform hover:scale-105 text-white ${className}`}
        style={{
            background: 'linear-gradient(45deg, #6B46C1, #8A2BE2)',
            transition: 'background 0.3s ease-in-out',
        }}
    >
        {children}
    </button>
);


function App() {
    const [step, setStep] = useState('intro');
    const [userData, setUserData] = useState({
        goal: '',
        focusArea: '',
        fitnessLevel: '',
        equipment: '',
        daysPerWeek: '3',
        weight: '',
        height: '',
        age: '',
        activityLevel: '',
        dietaryPreference: '',
        allergies: '',
        calorieTarget: ''
    });
    const [apiKey, setApiKey] = useState('');
    const [showApiKeyInput, setShowApiKeyInput] = useState(false);
    const [plan, setPlan] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [userId, setUserId] = useState(null);

    // Get user ID on component mount
    useEffect(() => {
        console.log('App component mounted, fetching user ID...');
        const fetchUserId = async () => {
            try {
                const id = await getUserId();
                console.log('User ID fetched:', id);
                setUserId(id);
            } catch (error) {
                console.error('Error fetching user ID:', error);
                const demoId = 'demo-user-' + Date.now();
                setUserId(demoId);
            }
        };
        fetchUserId();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setUserData(prev => ({ ...prev, [name]: value }));
    };

    const handleGeneratePlans = async () => {
        if (!userId) {
            setError("Authentication failed. Please refresh the page.");
            return;
        }

        const { goal, focusArea, fitnessLevel, equipment, daysPerWeek, weight, height, age, activityLevel, dietaryPreference, allergies, calorieTarget } = userData;

        // Validation for mandatory fields
        if (!goal || !focusArea || !fitnessLevel || !equipment || !daysPerWeek || !weight || !height || !age || !activityLevel) {
            setError("Please fill out all the required fields.");
            return;
        }

        // Check if API key is provided and valid
        console.log('API key check:', apiKey ? 'Present' : 'Missing');
        
        // Validate API key format (should be a long string, not a URL)
        if (apiKey && (apiKey.startsWith('http') || apiKey.length < 20)) {
            setError("Please enter a valid Gemini API key (not a URL). Get your free key at https://makersuite.google.com/app/apikey");
            return;
        }
        
        if (!apiKey) {
            console.log('No API key, showing demo plans');
            // Show demo plans instead of error
            const demoPlan = {
                workoutPlan: [
                    {
                        day: "Day 1 - Upper Body",
                        exercises: [
                            { exercise: "Push-ups", sets: "3", reps: "10-15", notes: "Modified on knees if needed", videoUrl: "https://www.youtube.com/watch?v=demo1" },
                            { exercise: "Dumbbell Rows", sets: "3", reps: "12 each arm", notes: "Focus on form", videoUrl: "https://www.youtube.com/watch?v=demo2" }
                        ]
                    },
                    {
                        day: "Day 2 - Lower Body",
                        exercises: [
                            { exercise: "Squats", sets: "3", reps: "15-20", notes: "Keep chest up", videoUrl: "https://www.youtube.com/watch?v=demo3" },
                            { exercise: "Lunges", sets: "3", reps: "10 each leg", notes: "Step forward slowly", videoUrl: "https://www.youtube.com/watch?v=demo4" }
                        ]
                    }
                ],
                mealPlan: [
                    {
                        day: "Day 1",
                        meals: [
                            { type: "Breakfast", description: "Greek yogurt with berries and granola" },
                            { type: "Lunch", description: "Grilled chicken salad with mixed greens" },
                            { type: "Dinner", description: "Salmon with quinoa and steamed vegetables" }
                        ]
                    },
                    {
                        day: "Day 2",
                        meals: [
                            { type: "Breakfast", description: "Oatmeal with banana and honey" },
                            { type: "Lunch", description: "Turkey wrap with avocado and vegetables" },
                            { type: "Dinner", description: "Lean beef stir-fry with brown rice" }
                        ]
                    }
                ],
                nutritionTips: [
                    "Stay hydrated by drinking at least 8 glasses of water daily",
                    "Include protein with every meal to support muscle recovery",
                    "Eat a variety of colorful vegetables for essential nutrients"
                ]
            };
            
            setPlan(demoPlan);
            setStep('displayPlans');
            await saveUserData(userId, { userData, generatedPlan: demoPlan, timestamp: new Date().toISOString() });
            return;
        }

        setError(null);
        setIsLoading(true);

        const prompt = `
            You are Aleva AI, a women-focused fitness and nutrition assistant.
            Generate a personalized workout plan and a 7-day meal plan.
            The plans must be safe, realistic, and tailored to the user's details.
            
            Workout Plan Details:
            - Fitness Goal: ${goal}
            - Focus Area: ${focusArea}
            - Fitness Level: ${fitnessLevel}
            - Available Equipment: ${equipment}
            - Days per week: ${daysPerWeek}
            - Include rest days.
            - Provide a unique placeholder video URL for each exercise, like 'https://www.youtube.com/watch?v=exercise_name_placeholder'.

            Meal Plan Details:
            - Current Weight: ${weight} kg
            - Height: ${height} cm
            - Age: ${age}
            - Activity Level: ${activityLevel}
            - Goal: ${goal}
            - Dietary Preference: ${dietaryPreference || 'No Restrictions'}
            - Allergies: ${allergies || 'none'}
            - Daily Calorie Target: ${calorieTarget || 'calculate based on user metrics'}
            - The plan should be a 7-day plan with Breakfast, Lunch, Dinner, and Snacks.
            - Keep meals balanced and realistic.
            - Include portion sizes and brief descriptions.

            Ensure the workout plan is a list of objects with 'day' and 'exercises' (an array of exercise objects).
            Ensure the meal plan is a list of objects with 'day' and 'meals' (an array of meal objects with 'type' and 'description').
            Also, include a list of 3 bullet-point style nutrition tips at the end.
            All measurements should be in metric units. The plans should prioritize safety and not suggest extreme calorie deficits or unsafe exercises.
        `;

        try {
            const generatedPlan = await generatePlanWithExponentialBackoff(prompt, planSchema, apiKey);
            setPlan(generatedPlan);
            setStep('displayPlans');
            // Save the generated plan to Firestore
            await saveUserData(userId, { userData, generatedPlan, timestamp: new Date().toISOString() });
        } catch (e) {
            setError("Sorry, I couldn't generate a plan right now. Please try again later.");
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const renderContent = () => {
        console.log('Rendering content for step:', step);
        switch (step) {
            case 'intro':
                return (
                    <div className="text-center">
                        <h1 className="text-5xl font-extrabold mb-4" style={{
                            background: 'linear-gradient(90deg, #ff69b4, #8a2be2)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent'
                        }}>
                            Hi there, I'm Aleva!
                        </h1>
                        <p className="text-xl text-gray-300 mb-8 max-w-xl mx-auto">
                            Your personal fitness and diet coach, here to help you reach your goals with safe, personalized plans. Let's get started!
                        </p>
                        <p className="text-sm text-gray-400 mb-4">
                            💡 You can try the app without an API key to see sample plans, or add your Gemini API key for personalized AI-generated plans!
                        </p>
                        
                        {/* API Key Input */}
                        <div className="mb-6 p-4 bg-gray-800 rounded-lg border border-pink-900/50">
                            <p className="text-sm text-gray-400 mb-3">
                                💡 To get AI-generated workout and meal plans, add your Google Gemini API key:
                            </p>
                            {!showApiKeyInput ? (
                                <button
                                    onClick={() => setShowApiKeyInput(true)}
                                    className="text-pink-400 hover:text-pink-300 text-sm underline"
                                >
                                    Add API Key
                                </button>
                            ) : (
                                <div className="space-y-3">
                                    <input
                                        type="password"
                                        placeholder="Enter your Gemini API key"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm placeholder-gray-400"
                                    />
                                    <div className="flex gap-2 justify-center">
                                        <button
                                            onClick={() => setShowApiKeyInput(false)}
                                            className="px-3 py-1 bg-gray-600 text-gray-300 rounded text-sm hover:bg-gray-500"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={() => setShowApiKeyInput(false)}
                                            className="px-3 py-1 bg-pink-600 text-white rounded text-sm hover:bg-pink-500"
                                        >
                                            Save
                                        </button>
                                    </div>
                                </div>
                            )}
                            <p className="text-xs text-gray-500 mt-2">
                                <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-pink-400 hover:text-pink-300 underline">
                                    Get your free API key here
                                </a>
                            </p>
                        </div>
                        
                        <GradientButton2 onClick={() => setStep('askGoal')}>
                            Start My Journey
                        </GradientButton2>
                    </div>
                );
            case 'askGoal':
                return (
                    <FormSection title="Tell me about your fitness goals.">
                        <RadioGroup
                            label="What is your primary fitness goal?"
                            name="goal"
                            options={[
                                { label: "Weight Loss", value: "Weight Loss" },
                                { label: "Toning", value: "Toning" },
                                { label: "Muscle Gain", value: "Muscle Gain" }
                            ]}
                            value={userData.goal}
                            onChange={handleChange}
                        />
                        <RadioGroup
                            label="Where would you like to focus?"
                            name="focusArea"
                            options={[
                                { label: "Abs", value: "Abs" },
                                { label: "Glutes", value: "Glutes" },
                                { label: "Arms", value: "Arms" },
                                { label: "Full Body", value: "Full Body" }
                            ]}
                            value={userData.focusArea}
                            onChange={handleChange}
                        />
                        <RadioGroup
                            label="What is your current fitness level?"
                            name="fitnessLevel"
                            options={[
                                { label: "Beginner", value: "Beginner" },
                                { label: "Intermediate", value: "Intermediate" },
                                { label: "Advanced", value: "Advanced" }
                            ]}
                            value={userData.fitnessLevel}
                            onChange={handleChange}
                        />
                        <RadioGroup
                            label="What equipment do you have access to?"
                            name="equipment"
                            options={[
                                { label: "None", value: "none" },
                                { label: "Home Gym", value: "home gym" },
                                { label: "Full Gym", value: "full gym" }
                            ]}
                            value={userData.equipment}
                            onChange={handleChange}
                        />
                        <Select
                            label="How many days per week can you train?"
                            name="daysPerWeek"
                            options={[
                                { label: "1 day", value: "1" },
                                { label: "2 days", value: "2" },
                                { label: "3 days", value: "3" },
                                { label: "4 days", value: "4" },
                                { label: "5 days", value: "5" },
                                { label: "6 days", value: "6" },
                                { label: "7 days", value: "7" }
                            ]}
                            value={userData.daysPerWeek}
                            onChange={handleChange}
                        />
                        <div className="flex justify-end mt-6">
                            <GradientButton2 onClick={() => setStep('askMetrics')}>
                                Next
                            </GradientButton2>
                        </div>
                    </FormSection>
                );
            case 'askMetrics':
                return (
                    <FormSection title="Let's get to know you better.">
                        <Input
                            label="Current Weight (kg)"
                            name="weight"
                            type="number"
                            value={userData.weight}
                            onChange={handleChange}
                            placeholder="e.g., 65"
                        />
                        <Input
                            label="Height (cm)"
                            name="height"
                            type="number"
                            value={userData.height}
                            onChange={handleChange}
                            placeholder="e.g., 170"
                        />
                        <Input
                            label="Age"
                            name="age"
                            type="number"
                            value={userData.age}
                            onChange={handleChange}
                            placeholder="e.g., 28"
                        />
                        <Select
                            label="What is your general activity level?"
                            name="activityLevel"
                            options={[
                                { label: "Sedentary (little to no exercise)", value: "Sedentary" },
                                { label: "Lightly Active (light exercise/sports 1-3 days/week)", value: "Lightly Active" },
                                { label: "Moderately Active (moderate exercise/sports 3-5 days/week)", value: "Moderately Active" },
                                { label: "Very Active (hard exercise/sports 6-7 days a week)", value: "Very Active" }
                            ]}
                            value={userData.activityLevel}
                            onChange={handleChange}
                        />
                        <div className="flex justify-between mt-6">
                            <button
                                onClick={() => setStep('askGoal')}
                                className="bg-gray-700 text-gray-300 font-bold py-3 px-8 rounded-full shadow-lg hover:bg-gray-600 transition-colors duration-300 transform hover:scale-105"
                            >
                                Back
                            </button>
                            <GradientButton2 onClick={() => setStep('askDiet')}>
                                Next
                            </GradientButton2>
                        </div>
                    </FormSection>
                );
            case 'askDiet':
                return (
                    <FormSection title="Almost there! Tell me about your food.">
                        <Select
                            label="Do you have any dietary preferences?"
                            name="dietaryPreference"
                            options={[
                                { label: "No Restrictions", value: "No Restrictions" },
                                { label: "Vegetarian", value: "Vegetarian" },
                                { label: "Vegan", value: "Vegan" },
                                { label: "Keto", value: "Keto" },
                                { label: "Pescatarian", value: "Pescatarian" }
                            ]}
                            value={userData.dietaryPreference}
                            onChange={handleChange}
                        />
                        <Input
                            label="Do you have any allergies? (optional)"
                            name="allergies"
                            value={userData.allergies}
                            onChange={handleChange}
                            placeholder="e.g., Peanuts, Dairy"
                        />
                        <Input
                            label="Daily Calorie Target (optional)"
                            name="calorieTarget"
                            type="number"
                            value={userData.calorieTarget}
                            onChange={handleChange}
                            placeholder="Aleva will calculate if left blank"
                        />
                        <div className="flex justify-between mt-6">
                            <button
                                onClick={() => setStep('askMetrics')}
                                className="bg-gray-700 text-gray-300 font-bold py-3 px-8 rounded-full shadow-lg hover:bg-gray-600 transition-colors duration-300 transform hover:scale-105"
                            >
                                Back
                            </button>
                            <GradientButton onClick={handleGeneratePlans} className="flex items-center justify-center">
                                {isLoading && <Loader className="mr-2 h-5 w-5" />}
                                {isLoading ? 'Generating...' : 'Generate My Plan'}
                            </GradientButton>
                        </div>
                        {!apiKey && (
                            <div className="mt-4 p-3 rounded-lg bg-blue-900/50 text-blue-300 text-sm flex items-center">
                                <span className="mr-2">ℹ️</span>
                                No API key? You'll see sample plans instead of personalized ones.
                            </div>
                        )}
                        {error && (
                            <div className="mt-4 p-4 rounded-lg bg-red-900 text-red-400 flex items-center">
                                <AlertCircle className="mr-2 h-5 w-5" />
                                {error}
                            </div>
                        )}
                    </FormSection>
                );
            case 'displayPlans':
                return (
                    <>
                        <div className="text-center">
                            <h1 className="text-4xl font-extrabold text-white mb-2" style={{
                                background: 'linear-gradient(90deg, #ff69b4, #8a2be2)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent'
                            }}>
                                You've Got This!
                            </h1>
                            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                                Here is your personalized plan to help you crush your goals. Remember, consistency is key!
                            </p>
                        </div>
                        {plan && (
                            <PlanDisplay
                                workoutPlan={plan.workoutPlan}
                                mealPlan={plan.mealPlan}
                                tips={plan.nutritionTips}
                            />
                        )}
                        <div className="text-center mt-12">
                            <p className="text-gray-500 mb-4 text-sm">Disclaimer: Always consult with a healthcare professional before starting any new diet or exercise program.</p>
                            <GradientButton2
                                onClick={() => { setStep('intro'); setPlan(null); setUserData({
                                    goal: '',
                                    focusArea: '',
                                    fitnessLevel: '',
                                    equipment: '',
                                    daysPerWeek: '3',
                                    weight: '',
                                    height: '',
                                    age: '',
                                    activityLevel: '',
                                    dietaryPreference: '',
                                    allergies: '',
                                    calorieTarget: ''
                                })}}
                            >
                                Start Over
                            </GradientButton2>
                        </div>
                    </>
                );
            default:
                return null;
        }
    };

    console.log('App component rendering, step:', step);
    return (
        <div className="relative flex flex-col items-center justify-center min-h-screen p-6 font-sans text-white">
            <style>
                {`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap');
                body {
                    font-family: 'Inter', sans-serif;
                    background: linear-gradient(180deg, #1f012e 0%, #3e1b52 50%, #1f012e 100%);
                    background-attachment: fixed;
                }
                .gradient-text {
                    background: linear-gradient(90deg, #ff69b4, #8a2be2);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                `}
            </style>
            <div className="absolute top-6 left-6 text-2xl font-bold text-white">
                ALEVA
            </div>
            {renderContent()}
        </div>
    );
}

// Render the app
console.log('About to render App component...');
console.log('Root element:', document.getElementById('root'));
console.log('React version:', React.version);
console.log('ReactDOM version:', ReactDOM.version);

// Wait for DOM to be ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderApp);
} else {
    renderApp();
}

function renderApp() {
    try {
        ReactDOM.render(<App />, document.getElementById('root'));
        console.log('App rendered successfully!');
    } catch (error) {
        console.error('Error rendering app:', error);
        // Fallback: show error message
        document.getElementById('root').innerHTML = `
            <div style="color: white; text-align: center; padding: 50px; font-family: Arial, sans-serif;">
                <h1>Error Loading Aleva</h1>
                <p>There was an error loading the app. Please check the console for details.</p>
                <p>Error: ${error.message}</p>
            </div>
        `;
    }
}

