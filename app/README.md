# WannaPet Web App
 
## Architecture
 
The WannaPet Web App is divided into four main components:
 
- **Frontend**: Responsible for the user interface.
  - React with RSBuild.
  - The frontend is served by this component, but actually runs on the client side.
- **Backend**: Handles the server-side logic, database interactions, and API endpoints.
  - Python with FastAPI framework.
- **Database**: Stores all the necessary data for the application.
  - PostgreSQL database.
- **Gateway**: Acts as an intermediary between the frontend and backend. Forwards requests to the respective module.
  - Nginx server.
Each module is deployed in a separate container. The containers are connected internally with a private network, allowing them to communicate with each other without exposing internal ports to the outside world. The gateway container is the only one exposed to the outside world.
 
### Components
 
![Components Diagram](./docs/components.png)
 
### Environment
 
A `.env` file is required to run the application. You can create it by copying the `.env.example` file and filling in the required values.
 
## Email Service
 
The application sends transactional emails (e.g. account verification, breeder application notifications) via SMTP. The recommended setup uses a **Google App Password**, which lets you authenticate with Gmail without using your main account password.
 
### 1 — Generate a Google App Password
 
1. Go to your Google Account → **Security**.
2. Under *How you sign in to Google*, make sure **2-Step Verification** is enabled.
3. Back on the Security page, search for **App passwords** (or go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)).
4. Select app **Mail** and device **Other (custom name)**, type `WannaPet`, and click **Generate**.
5. Copy the 16-character password shown — you will not be able to see it again.
### 2 — Configure the `.env` file
 
Add the following variables to your `.env` file, replacing the placeholders with your own values:
 
```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=xxxx xxxx xxxx xxxx   # 16-character App Password (spaces are optional)
SENDER_EMAIL=your-email@gmail.com   # Address that appears in the From field
```
 
> **Example** (using a real account as reference):
> ```dotenv
> SMTP_HOST=smtp.gmail.com
> SMTP_PORT=587
> SMTP_USER=pedrosapassos@gmail.com
> SMTP_PASSWORD=APP_PASSWORD
> SENDER_EMAIL=pedrosapassos@gmail.com
> ```
 
### Notes
 
- `SMTP_USER` and `SENDER_EMAIL` are usually the same Gmail address, but `SENDER_EMAIL` can be a display alias if your account supports *Send mail as*.
- Port `587` uses **STARTTLS**. Do not change it unless you know what you are doing.
- Never commit a real App Password to version control. Keep `.env` in `.gitignore`.
- If emails stop being delivered, regenerate the App Password in your Google Account and update the `.env` file — the old password is immediately invalidated.
---
 
## Run
 
To run the application, run the following commands from the repository root directory:
 
### Deployment environment
 
For the **development** environment, execute:
 
```bash
app/dev.bash
```
 
And access the application at `http://localhost:3000`. The development environment includes hot-reloading for both the frontend and backend, allowing you to see changes in real-time without needing to restart the containers.
 
### Production environment
 
For the **production** environment, execute in the server:
 
```bash
app/run.bash
```
 
And access the application at `http://localhost:3000` (TODO: or the site URL). The production environment is optimized for performance and security, and does not include hot-reloading.
 
> Note: Make sure to set up the environment variables correctly before running the application in production.
 