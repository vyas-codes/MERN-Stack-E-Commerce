#downloads and sets base image of the node version to build up,pulls official Nodejs runtime env
#everything additional will be built on this runtime env
FROM node:24.12.0-alpine

#creates a working dir with the name app,all the cmds will run wrt app
WORKDIR /app

#copies package-log from from project's local dir to container's cwd(app)
#this is done so that everytime the dependencies do not have to be re-installed after change(caching)
COPY package*.json ./

#executes build command inside container image during creation
RUN npm ci 

#loads the remaining files and folder from the projects local dir to container cwd(app)
COPY . .

#by default the root user is the kinda admin, so if it is the owner of the docker file, an attack can
#compromise a lot of layers, so we change the user to node with limited access and authority
USER node

#this tells docker on which port locally is they system running
EXPOSE 5000

#docker basically hands over the execution to npm by running npm start
CMD ["npm","start"]