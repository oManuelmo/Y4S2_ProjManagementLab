import React, {useState, useEffect} from 'react';

const MainPage: React.FC = () => {
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch('/api/')
        .then(res => res.json())
        .then(data => setMessage(data.message))
        .catch(err => {
            console.error(err);
            setMessage("Error fetching message from backend");
        });
    }, []);

    return (<>
        <h1>Main Page</h1>
        <h2>Hello, World!</h2>
        <h2>{message}</h2>
    </>);
}

export default MainPage;
