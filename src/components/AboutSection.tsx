import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Code, Database, Brain, Server, GraduationCap } from "lucide-react";

const technologies = [
  { name: "NLP", icon: Brain, description: "Natural Language Processing for text analysis" },
  { name: "Machine Learning", icon: Code, description: "Logistic Regression classification model" },
  { name: "Flask API", icon: Server, description: "Python-based REST API backend" },
  { name: "Database", icon: Database, description: "Cloud database for prediction storage" },
];

const AboutSection = () => {
  return (
    <section className="py-16 md:py-20" id="about">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 mb-4">
              <GraduationCap className="h-6 w-6 text-primary" />
              <Badge variant="outline" className="text-primary border-primary">
                Academic Project
              </Badge>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              About This Project
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              This system was developed as an AIML Minor Project to demonstrate the practical 
              application of Natural Language Processing and Machine Learning in detecting 
              fraudulent job postings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {technologies.map((tech, index) => (
              <Card key={index} className="bg-card border-border/50">
                <CardContent className="flex items-start gap-4 pt-6">
                  <div className="flex-shrink-0 w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center">
                    <tech.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">{tech.name}</h3>
                    <p className="text-sm text-muted-foreground">{tech.description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-6 text-center">
              <p className="text-muted-foreground mb-4">
                This project is developed for educational purposes to showcase the integration 
                of frontend technologies with machine learning backend services.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Badge variant="secondary">Python</Badge>
                <Badge variant="secondary">Flask</Badge>
                <Badge variant="secondary">TF-IDF</Badge>
                <Badge variant="secondary">Logistic Regression</Badge>
                <Badge variant="secondary">React</Badge>
                <Badge variant="secondary">TypeScript</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
